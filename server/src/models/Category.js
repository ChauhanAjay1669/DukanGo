import mongoose from 'mongoose';
import { BUSINESS_MODELS } from '@dukaango/shared-constants';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    parentCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    businessModel: {
      type: String,
      enum: Object.values(BUSINESS_MODELS),
      default: BUSINESS_MODELS.PRODUCT_BASED,
    },
    icon: {
      type: String,
      trim: true,
      default: 'package',
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema);
