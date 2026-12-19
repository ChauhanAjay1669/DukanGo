import mongoose from 'mongoose';
import { UNITS } from '@dukaango/shared-constants';

export const PRODUCT_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  ARCHIVED: 'ARCHIVED',
});

export const PRODUCT_VERIFICATION_STATUS = Object.freeze({
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    normalizedName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    subcategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    variant: {
      type: String,
      trim: true,
      default: '',
    },
    packageSize: {
      type: String,
      trim: true,
      required: true,
    },
    unit: {
      type: String,
      enum: UNITS,
      required: true,
    },
    barcode: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },
    gtin: {
      type: String,
      trim: true,
      sparse: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    images: {
      type: [String],
      default: [],
    },
    searchKeywords: {
      type: [String],
      default: [],
      index: true,
    },
    productStatus: {
      type: String,
      enum: Object.values(PRODUCT_STATUS),
      default: PRODUCT_STATUS.ACTIVE,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(PRODUCT_VERIFICATION_STATUS),
      default: PRODUCT_VERIFICATION_STATUS.PENDING,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate canonical product identity for same brand + normalizedName + variant + packageSize + unit
productSchema.index(
  { normalizedName: 1, brand: 1, variant: 1, packageSize: 1, unit: 1 },
  { name: 'product_identity_idx' }
);

productSchema.index({ name: 'text', brand: 'text', searchKeywords: 'text' });

export const Product = mongoose.model('Product', productSchema);
