import mongoose from 'mongoose';

const stockAlertSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorListing',
      required: true,
      index: true,
    },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'NOTIFIED'],
      default: 'ACTIVE',
      index: true,
    },
    notifiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

stockAlertSchema.index({ customerId: 1, listingId: 1 }, { unique: true });

export const StockAlert = mongoose.model('StockAlert', stockAlertSchema);
