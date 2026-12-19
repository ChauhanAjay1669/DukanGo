import mongoose from 'mongoose';
import { BUSINESS_MODELS } from '@dukaango/shared-constants';

export const SHOP_VERIFICATION_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
});

const openingHourSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      required: true,
    },
    openTime: { type: String, default: '08:00' },
    closeTime: { type: String, default: '22:00' },
    isClosed: { type: Boolean, default: false },
  },
  { _id: false }
);

const shopSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    businessModel: {
      type: String,
      enum: Object.values(BUSINESS_MODELS),
      default: BUSINESS_MODELS.PRODUCT_BASED,
    },
    categories: {
      type: [String],
      default: ['grocery'],
      index: true,
    },
    address: {
      line1: { type: String, required: true, trim: true },
      line2: { type: String, trim: true, default: '' },
      landmark: { type: String, trim: true, default: '' },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      pincode: { type: String, required: true, trim: true },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      // GeoJSON order: [longitude, latitude]
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator(coords) {
            return (
              Array.isArray(coords) &&
              coords.length === 2 &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90
            );
          },
          message: 'Location coordinates must be [longitude, latitude]',
        },
      },
    },
    deliveryRadiusKm: {
      type: Number,
      default: 3,
      min: 0.5,
      max: 50,
    },
    deliveryConfig: {
      supportsShopDelivery: { type: Boolean, default: true },
      supportsPlatformDelivery: { type: Boolean, default: true },
      baseDeliveryFeePaise: { type: Number, default: 2000, min: 0 },
      freeDeliveryAbovePaise: { type: Number, default: 49900, min: 0 },
    },
    openingHours: {
      type: [openingHourSchema],
      default: () => [
        { day: 'MON', openTime: '08:00', closeTime: '22:00', isClosed: false },
        { day: 'TUE', openTime: '08:00', closeTime: '22:00', isClosed: false },
        { day: 'WED', openTime: '08:00', closeTime: '22:00', isClosed: false },
        { day: 'THU', openTime: '08:00', closeTime: '22:00', isClosed: false },
        { day: 'FRI', openTime: '08:00', closeTime: '22:00', isClosed: false },
        { day: 'SAT', openTime: '08:00', closeTime: '22:00', isClosed: false },
        { day: 'SUN', openTime: '09:00', closeTime: '21:00', isClosed: false },
      ],
    },
    isOpenNow: {
      type: Boolean,
      default: true,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(SHOP_VERIFICATION_STATUS),
      default: SHOP_VERIFICATION_STATUS.PENDING,
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    isGstRegistered: {
      type: Boolean,
      default: false,
    },
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

shopSchema.index({ location: '2dsphere' });
shopSchema.index({ verificationStatus: 1, isDeleted: 1 });

export const Shop = mongoose.model('Shop', shopSchema);
