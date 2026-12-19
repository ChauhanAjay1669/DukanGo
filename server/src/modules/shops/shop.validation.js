import { z } from 'zod';
import { BUSINESS_MODELS } from '@dukaango/shared-constants';
import { SHOP_VERIFICATION_STATUS } from '../../models/Shop.js';
import { normalizeIndianPhone } from '../auth/auth.validation.js';

const openingHourSchema = z.object({
  day: z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']),
  openTime: z.string().regex(/^\d{2}:\d{2}$/, 'Format must be HH:MM'),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/, 'Format must be HH:MM'),
  isClosed: z.boolean().default(false),
});

export const createShopSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  phone: z
    .string()
    .trim()
    .transform((val, ctx) => {
      const normalized = normalizeIndianPhone(val);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Must be a valid 10-digit Indian mobile number',
        });
        return z.NEVER;
      }
      return normalized;
    }),
  businessModel: z
    .enum(Object.values(BUSINESS_MODELS))
    .default(BUSINESS_MODELS.PRODUCT_BASED),
  categories: z.array(z.string().trim().min(1)).min(1).default(['grocery']),
  address: z.object({
    line1: z.string().trim().min(3),
    line2: z.string().trim().optional(),
    landmark: z.string().trim().optional(),
    city: z.string().trim().min(2),
    state: z.string().trim().min(2),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  }),
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  deliveryRadiusKm: z.number().min(0.5).max(50).default(3),
  deliveryConfig: z
    .object({
      supportsShopDelivery: z.boolean().default(true),
      supportsPlatformDelivery: z.boolean().default(true),
      baseDeliveryFeePaise: z.number().int().min(0).default(2000),
      freeDeliveryAbovePaise: z.number().int().min(0).default(49900),
    })
    .optional(),
  openingHours: z.array(openingHourSchema).optional(),
  isGstRegistered: z.boolean().default(false),
  gstNumber: z.string().trim().toUpperCase().optional(),
});

export const updateShopSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  categories: z.array(z.string().trim().min(1)).min(1).optional(),
  deliveryRadiusKm: z.number().min(0.5).max(50).optional(),
  deliveryConfig: z
    .object({
      supportsShopDelivery: z.boolean().optional(),
      supportsPlatformDelivery: z.boolean().optional(),
      baseDeliveryFeePaise: z.number().int().min(0).optional(),
      freeDeliveryAbovePaise: z.number().int().min(0).optional(),
    })
    .optional(),
  openingHours: z.array(openingHourSchema).optional(),
  isOpenNow: z.boolean().optional(),
});

export const approvalSchema = z.object({
  status: z.enum([
    SHOP_VERIFICATION_STATUS.APPROVED,
    SHOP_VERIFICATION_STATUS.REJECTED,
    SHOP_VERIFICATION_STATUS.SUSPENDED,
  ]),
  rejectionReason: z.string().trim().max(300).optional(),
});

export const nearbyShopsQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(0.5).max(50).default(10),
  category: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
