import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
    },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerSnapshot: {
      shopName: String,
      phone: String,
      address: String,
      isGstRegistered: Boolean,
      gstNumber: String,
    },
    customerSnapshot: {
      name: String,
      phone: String,
      deliveryAddress: String,
    },
    items: [
      {
        productName: String,
        packageSize: String,
        unit: String,
        quantity: Number,
        unitPricePaise: Number,
        lineTotalPaise: Number,
      },
    ],
    subtotalPaise: { type: Number, required: true },
    deliveryFeePaise: { type: Number, required: true },
    discountPaise: { type: Number, default: 0 },
    taxPaise: { type: Number, default: 0 },
    totalPaise: { type: Number, required: true },
    paymentMethod: String,
    paymentStatus: String,
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Invoice = mongoose.model('Invoice', invoiceSchema);
