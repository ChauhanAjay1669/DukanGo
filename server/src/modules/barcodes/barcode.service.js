import { BARCODE_STATUS, USER_ROLES } from '@dukaango/shared-constants';
import { ProductBarcode } from '../../models/ProductBarcode.js';
import { VendorListing } from '../../models/VendorListing.js';
import { AppError } from '../../utils/AppError.js';
import {
  normalizeProductIdentity,
  validateAndNormalizeBarcode,
} from '../../utils/barcode.utils.js';
import { createCentralProduct } from '../products/product.service.js';

export async function lookupBarcode(rawCode, shopId) {
  const check = validateAndNormalizeBarcode(rawCode);
  if (!check.valid) {
    throw new AppError(check.reason, 400, 'INVALID_BARCODE');
  }

  const record = await ProductBarcode.findOne({ barcode: check.normalized }).populate({
    path: 'productId',
    populate: { path: 'categoryId', select: 'name slug' },
  });

  if (!record || !record.productId) {
    return {
      status: BARCODE_STATUS.PRODUCT_NOT_FOUND,
      barcode: check.normalized,
      format: check.format,
      product: null,
      existingListing: null,
    };
  }

  let status = BARCODE_STATUS.PRODUCT_NEEDS_VERIFICATION;
  if (record.verificationStatus === 'VERIFIED') {
    status = BARCODE_STATUS.PRODUCT_FOUND;
  } else if (record.verificationStatus === 'CONFLICT') {
    status = BARCODE_STATUS.POSSIBLE_PRODUCT_CONFLICT;
  }

  let existingListing = null;
  if (shopId) {
    existingListing = await VendorListing.findOne({
      shopId,
      productId: record.productId._id,
    });
  }

  return {
    status,
    barcode: check.normalized,
    format: record.format,
    barcodeId: record._id,
    product: record.productId,
    existingListing,
  };
}

export async function registerBarcodeProduct(user, input) {
  const check = validateAndNormalizeBarcode(input.barcode);
  if (!check.valid) {
    throw new AppError(check.reason, 400, 'INVALID_BARCODE');
  }

  const existingBarcode = await ProductBarcode.findOne({
    barcode: check.normalized,
  }).populate('productId');

  if (existingBarcode && existingBarcode.productId) {
    const existingProduct = existingBarcode.productId;
    const incomingIdentity = normalizeProductIdentity({
      name: input.name,
      brand: input.brand || '',
      variant: input.variant || '',
      packageSize: input.packageSize,
      unit: input.unit,
    });

    const sameIdentity =
      existingProduct.normalizedName === incomingIdentity.normalizedName &&
      (existingProduct.brand || '').toLowerCase() === incomingIdentity.normalizedBrand &&
      (existingProduct.variant || '').toLowerCase() === incomingIdentity.normalizedVariant &&
      existingProduct.packageSize.toLowerCase() === incomingIdentity.normalizedPackageSize &&
      existingProduct.unit === incomingIdentity.unit;

    if (sameIdentity) {
      return {
        status: BARCODE_STATUS.BARCODE_ALREADY_REGISTERED,
        barcodeRecord: existingBarcode,
        product: existingProduct,
        created: false,
      };
    }

    // Conflicting product details for the same barcode -> flag for admin review, never overwrite
    existingBarcode.verificationStatus = 'CONFLICT';
    existingBarcode.conflictReports.push({
      reportedBy: user._id,
      shopId: input.shopId || undefined,
      reportedName: input.name,
      reportedBrand: input.brand || '',
      reportedVariant: input.variant || '',
      reportedPackageSize: `${input.packageSize} ${input.unit}`,
      notes: 'Automatic conflict detected during barcode registration',
    });
    await existingBarcode.save();

    throw new AppError(
      'Barcode is already registered to a different product or variant. Flagged for admin review.',
      409,
      BARCODE_STATUS.POSSIBLE_PRODUCT_CONFLICT,
      {
        existingProduct: {
          id: existingProduct._id,
          name: existingProduct.name,
          brand: existingProduct.brand,
          variant: existingProduct.variant,
          packageSize: existingProduct.packageSize,
          unit: existingProduct.unit,
        },
      }
    );
  }

  const { product } = await createCentralProduct(user, {
    ...input,
    barcode: check.normalized,
  });

  const barcodeRecord = await ProductBarcode.create({
    barcode: check.normalized,
    format: check.format,
    productId: product._id,
    verificationStatus: user.role === USER_ROLES.ADMIN ? 'VERIFIED' : 'PENDING',
    createdBy: user._id,
  });

  return {
    status:
      barcodeRecord.verificationStatus === 'VERIFIED'
        ? BARCODE_STATUS.PRODUCT_FOUND
        : BARCODE_STATUS.PRODUCT_NEEDS_VERIFICATION,
    barcodeRecord,
    product,
    created: true,
  };
}

export async function reportBarcodeConflict(barcodeId, user, payload) {
  const record = await ProductBarcode.findById(barcodeId);
  if (!record) {
    throw new AppError('Barcode record not found', 404, 'BARCODE_NOT_FOUND');
  }

  record.verificationStatus = 'CONFLICT';
  record.conflictReports.push({
    reportedBy: user._id,
    shopId: payload.shopId || undefined,
    reportedName: payload.reportedName,
    reportedBrand: payload.reportedBrand,
    reportedVariant: payload.reportedVariant,
    reportedPackageSize: payload.reportedPackageSize,
    notes: payload.notes,
  });
  await record.save();

  return record;
}

export async function listBarcodeConflicts() {
  return ProductBarcode.find({ verificationStatus: 'CONFLICT' })
    .populate('productId')
    .sort({ updatedAt: -1 });
}

export async function listPendingBarcodes() {
  return ProductBarcode.find({ verificationStatus: 'PENDING' })
    .populate({
      path: 'productId',
      populate: { path: 'categoryId', select: 'name slug' },
    })
    .sort({ createdAt: -1 });
}

export async function verifyOrResolveBarcode({ barcodeId, verificationStatus }) {
  const record = await ProductBarcode.findById(barcodeId).populate('productId');
  if (!record) {
    throw new AppError('Barcode record not found', 404, 'BARCODE_NOT_FOUND');
  }

  record.verificationStatus = verificationStatus;
  if (verificationStatus === 'VERIFIED') {
    record.conflictReports.forEach((report) => {
      if (report.status === 'OPEN') report.status = 'RESOLVED';
    });
    if (record.productId) {
      record.productId.verificationStatus = 'VERIFIED';
      await record.productId.save();
    }
  }

  await record.save();
  return record;
}
