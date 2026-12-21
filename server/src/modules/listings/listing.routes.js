import { Router } from 'express';
import { z } from 'zod';
import { UNITS, USER_ROLES } from '@dukaango/shared-constants';
import { VendorListing } from '../../models/VendorListing.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as listingService from './listing.service.js';

const bulkTierSchema = z.object({
  minQuantity: z.number().int().min(2),
  unitPricePaise: z.number().int().min(0),
});

const createListingSchema = z.object({
  shopId: z.string().min(1),
  productId: z.string().min(1),
  sellingPricePaise: z.number().int().min(0),
  mrpPaise: z.number().int().min(0).nullable().optional(),
  offerPricePaise: z.number().int().min(0).nullable().optional(),
  clearancePricePaise: z.number().int().min(0).nullable().optional(),
  expiryDate: z.string().datetime().nullable().optional(),
  bulkTiers: z.array(bulkTierSchema).optional(),
  stockQuantity: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).optional(),
  unit: z.enum(UNITS).optional(),
  listingStatus: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

const updateListingSchema = z.object({
  sellingPricePaise: z.number().int().min(0).optional(),
  mrpPaise: z.number().int().min(0).nullable().optional(),
  offerPricePaise: z.number().int().min(0).nullable().optional(),
  clearancePricePaise: z.number().int().min(0).nullable().optional(),
  expiryDate: z.string().datetime().nullable().optional(),
  bulkTiers: z.array(bulkTierSchema).optional(),
  stockQuantity: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  listingStatus: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

const bulkSchema = z.object({
  shopId: z.string().min(1),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        sellingPricePaise: z.number().int().min(0),
        mrpPaise: z.number().int().min(0).nullable().optional(),
        offerPricePaise: z.number().int().min(0).nullable().optional(),
        stockQuantity: z.number().int().min(0),
        unit: z.enum(UNITS).optional(),
      })
    )
    .min(1)
    .max(100),
});

const router = Router();

router.use(authenticate, authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN));

router.get(
  '/admin/all',
  authorizeRoles(USER_ROLES.ADMIN),
  asyncHandler(async (_req, res) => {
    const listings = await VendorListing.find()
      .populate('shopId', 'name')
      .populate('productId', 'name brand packageSize unit barcode')
      .sort({ updatedAt: -1 })
      .limit(100);
    res.status(200).json({ success: true, data: { listings } });
  })
);

router.get(
  '/my-shop',
  asyncHandler(async (req, res) => {
    const { shopId, filter } = z
      .object({
        shopId: z.string().min(1),
        filter: z.enum(['all', 'low_stock', 'out_of_stock']).default('all'),
      })
      .parse(req.query);

    const listings = await listingService.getShopListings(req.user, { shopId, filter });
    res.status(200).json({ success: true, data: { listings } });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = createListingSchema.parse(req.body);
    const listing = await listingService.createVendorListing(req.user, input);
    res.status(201).json({ success: true, data: { listing } });
  })
);

router.post(
  '/bulk',
  asyncHandler(async (req, res) => {
    const input = bulkSchema.parse(req.body);
    const results = await listingService.bulkUpsertListings(req.user, input);
    res.status(200).json({ success: true, data: { results } });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const updates = updateListingSchema.parse(req.body);
    const listing = await listingService.updateVendorListing(req.params.id, req.user, updates);
    res.status(200).json({ success: true, data: { listing } });
  })
);

router.patch(
  '/:id/stock',
  asyncHandler(async (req, res) => {
    const { stockQuantity } = z.object({ stockQuantity: z.number().int().min(0) }).parse(req.body);
    const listing = await listingService.updateVendorListing(req.params.id, req.user, {
      stockQuantity,
    });
    res.status(200).json({ success: true, data: { listing } });
  })
);

router.patch(
  '/:id/price',
  asyncHandler(async (req, res) => {
    const updates = z
      .object({
        sellingPricePaise: z.number().int().min(0),
        mrpPaise: z.number().int().min(0).nullable().optional(),
        offerPricePaise: z.number().int().min(0).nullable().optional(),
      })
      .parse(req.body);
    const listing = await listingService.updateVendorListing(req.params.id, req.user, updates);
    res.status(200).json({ success: true, data: { listing } });
  })
);

export default router;
