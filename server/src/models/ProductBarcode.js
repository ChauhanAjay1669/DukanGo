import mongoose from 'mongoose';

export const BARCODE_FORMATS = Object.freeze({
  EAN_13: 'EAN_13',
  EAN_8: 'EAN_8',
  UPC_A: 'UPC_A',
  UPC_E: 'UPC_E',
  CODE_128: 'CODE_128',
  INTERNAL_SKU: 'INTERNAL_SKU',
});

const productBarcodeSchema = new mongoose.Schema(
  {
    barcode: {
      type: String,
      required: true,
      trim: true,
    },
    format: {
      type: String,
      enum: Object.values(BARCODE_FORMATS),
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'CONFLICT', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    isAlias: {
      type: Boolean,
      default: false,
    },
    conflictReports: [
      {
        reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
        reportedName: { type: String, trim: true },
        reportedBrand: { type: String, trim: true },
        reportedVariant: { type: String, trim: true },
        reportedPackageSize: { type: String, trim: true },
        notes: { type: String, trim: true },
        status: { type: String, enum: ['OPEN', 'RESOLVED', 'DISMISSED'], default: 'OPEN' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Only one active verified mapping per canonical barcode
productBarcodeSchema.index(
  { barcode: 1 },
  {
    unique: true,
    partialFilterExpression: { verificationStatus: { $in: ['VERIFIED', 'PENDING', 'CONFLICT'] } },
  }
);

export const ProductBarcode = mongoose.model('ProductBarcode', productBarcodeSchema);
