import mongoose from 'mongoose';

const priceOfferSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorListing',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    originalUnitPricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    proposedUnitPricePaise: {
      type: Number,
      required: true,
      min: 1,
    },
    counterUnitPricePaise: {
      type: Number,
      min: 1,
      default: null,
    },
    agreedUnitPricePaise: {
      type: Number,
      min: 1,
      default: null,
    },
    reason: {
      type: String,
      enum: ['BULK_PURCHASE', 'NEAR_EXPIRY', 'BARGAIN', 'OTHER'],
      default: 'BARGAIN',
    },
    customerNote: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    vendorNote: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    status: {
      type: String,
      enum: ['PENDING', 'COUNTERED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'USED'],
      default: 'PENDING',
      index: true,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 2 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

export const PriceOffer = mongoose.model('PriceOffer', priceOfferSchema);
