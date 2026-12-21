import { Product, PRODUCT_VERIFICATION_STATUS } from '../../models/Product.js';
import { Category } from '../../models/Category.js';
import { AppError } from '../../utils/AppError.js';
import { normalizeProductIdentity } from '../../utils/barcode.utils.js';
import { USER_ROLES } from '@dukaango/shared-constants';

export async function createCentralProduct(user, input) {
  let category = null;
  if (input.categoryId) {
    try {
      category = await Category.findById(input.categoryId);
    } catch {
      category = null;
    }
  }
  if (!category && input.categoryName) {
    const slug = input.categoryName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    category = await Category.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name: input.categoryName.trim(), slug, isActive: true } },
      { upsert: true, new: true }
    );
  }
  if (!category) {
    throw new AppError('Category not found. Provide categoryId or categoryName.', 404, 'CATEGORY_NOT_FOUND');
  }

  const identity = normalizeProductIdentity({
    name: input.name,
    brand: input.brand,
    variant: input.variant,
    packageSize: input.packageSize,
    unit: input.unit,
  });

  // Never create duplicate central product for identical name + brand + variant + packageSize + unit
  const existing = await Product.findOne({
    normalizedName: identity.normalizedName,
    brand: new RegExp(`^${escapeRegExp(input.brand.trim())}$`, 'i'),
    variant: new RegExp(`^${escapeRegExp(input.variant.trim())}$`, 'i'),
    packageSize: new RegExp(`^${escapeRegExp(input.packageSize.trim())}$`, 'i'),
    unit: input.unit,
    isDeleted: false,
  });

  if (existing) {
    return { product: existing, created: false };
  }

  const keywords = new Set([
    ...input.searchKeywords.map((k) => k.toLowerCase()),
    identity.normalizedName,
    ...(input.brand ? [input.brand.trim().toLowerCase()] : []),
    ...(input.variant ? [input.variant.trim().toLowerCase()] : []),
  ]);

  const product = await Product.create({
    name: input.name.trim(),
    normalizedName: identity.normalizedName,
    brand: input.brand.trim(),
    categoryId: category._id,
    subcategoryId: input.subcategoryId || null,
    variant: input.variant.trim(),
    packageSize: input.packageSize.trim(),
    unit: input.unit,
    barcode: input.barcode || undefined,
    gtin: input.gtin || undefined,
    description: input.description,
    images: input.images,
    searchKeywords: Array.from(keywords),
    verificationStatus:
      user.role === USER_ROLES.ADMIN
        ? PRODUCT_VERIFICATION_STATUS.VERIFIED
        : PRODUCT_VERIFICATION_STATUS.PENDING,
    createdBy: user._id,
  });

  return { product, created: true };
}

export async function listCentralProducts({ q, categoryId, brand, verificationStatus, page, limit }) {
  const filter = { isDeleted: false };

  if (categoryId) filter.categoryId = categoryId;
  if (brand) filter.brand = { $regex: escapeRegExp(brand), $options: 'i' };
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (q) {
    const regex = new RegExp(escapeRegExp(q), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { searchKeywords: regex }, { barcode: q }];
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { products, total, page, limit };
}

export async function getCentralProductById(id) {
  const product = await Product.findOne({ _id: id, isDeleted: false }).populate(
    'categoryId',
    'name slug'
  );
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }
  return product;
}

export async function updateCentralProduct(id, updates) {
  const product = await Product.findOne({ _id: id, isDeleted: false });
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  if (updates.name !== undefined) {
    product.name = updates.name;
    product.normalizedName = updates.name.trim().toLowerCase().replace(/\s+/g, ' ');
  }
  if (updates.brand !== undefined) product.brand = updates.brand;
  if (updates.variant !== undefined) product.variant = updates.variant;
  if (updates.packageSize !== undefined) product.packageSize = updates.packageSize;
  if (updates.unit !== undefined) product.unit = updates.unit;
  if (updates.description !== undefined) product.description = updates.description;
  if (updates.images !== undefined) product.images = updates.images;
  if (updates.searchKeywords !== undefined) product.searchKeywords = updates.searchKeywords;
  if (updates.productStatus !== undefined) product.productStatus = updates.productStatus;
  if (updates.verificationStatus !== undefined) {
    product.verificationStatus = updates.verificationStatus;
  }

  await product.save();
  return product;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
