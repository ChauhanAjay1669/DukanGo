import mongoose from 'mongoose';
import { UNITS } from '@dukaango/shared-constants';

const vendorListingSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    sellingPricePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'sellingPricePaise must be an integer',
      },
    },
    mrpPaise: {
      type: Number,
      min: 0,
      default: null,
    },
    offerPricePaise: {
      type: Number,
      min: 0,
      default: null,
    },
    clearancePricePaise: {
      type: Number,
      min: 0,
      default: null,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    bulkTiers: {
      type: [
        {
          minQuantity: { type: Number, required: true, min: 2 },
          unitPricePaise: { type: Number, required: true, min: 0 },
        },
      ],
      default: [],
    },
    stockQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'stockQuantity must be an integer',
      },
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    unit: {
      type: String,
      enum: UNITS,
      required: true,
    },
    availability: {
      type: String,
      enum: ['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'],
      default: 'IN_STOCK',
    },
    listingStatus: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
      index: true,
    },
    lastStockUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    lastPriceUpdatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

vendorListingSchema.index({ shopId: 1, productId: 1 }, { unique: true });

vendorListingSchema.pre('save', function updateAvailability(next) {
  if (this.stockQuantity <= 0) {
    this.availability = 'OUT_OF_STOCK';
  } else if (this.stockQuantity <= this.lowStockThreshold) {
    this.availability = 'LOW_STOCK';
  } else {
    this.availability = 'IN_STOCK';
  }
  next();
});

export const VendorListing = mongoose.model('VendorListing', vendorListingSchema);
