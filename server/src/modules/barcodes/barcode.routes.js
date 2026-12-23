import { Router } from 'express';
import { z } from 'zod';
import { UNITS, USER_ROLES } from '@dukaango/shared-constants';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { productImagesSchema } from '../../utils/productImage.js';
import * as barcodeService from './barcode.service.js';

const registerBarcodeSchema = z.object({
  barcode: z.string().trim().min(4).max(48),
  shopId: z.string().optional(),
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().max(80).default(''),
  categoryId: z.string().optional(),
  categoryName: z.string().trim().min(2).max(80).optional(),
  subcategoryId: z.string().optional().nullable(),
  variant: z.string().trim().max(80).default(''),
  packageSize: z.string().trim().min(1).max(40),
  unit: z.enum(UNITS),
  description: z.string().trim().max(1000).default(''),
  images: productImagesSchema.default([]),
  searchKeywords: z.array(z.string().trim()).default([]),
});

const reportConflictSchema = z.object({
  shopId: z.string().optional(),
  reportedName: z.string().trim().optional(),
  reportedBrand: z.string().trim().optional(),
  reportedVariant: z.string().trim().optional(),
  reportedPackageSize: z.string().trim().optional(),
  notes: z.string().trim().max(500).optional(),
});

const verifyBarcodeSchema = z.object({
  barcodeId: z.string().min(1),
  verificationStatus: z.enum(['VERIFIED', 'REJECTED']),
});

const router = Router();

router.get(
  '/conflicts',
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  asyncHandler(async (_req, res) => {
    const conflicts = await barcodeService.listBarcodeConflicts();
    res.status(200).json({ success: true, data: { conflicts } });
  })
);

router.get(
  '/pending',
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  asyncHandler(async (_req, res) => {
    const pending = await barcodeService.listPendingBarcodes();
    res.status(200).json({ success: true, data: { pending } });
  })
);

router.get(
  '/:code/lookup',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await barcodeService.lookupBarcode(req.params.code, req.query.shopId);
    res.status(200).json({ success: true, data });
  })
);

router.post(
  '/register',
  authenticate,
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const input = registerBarcodeSchema.parse(req.body);
    const data = await barcodeService.registerBarcodeProduct(req.user, input);
    res.status(data.created ? 201 : 200).json({ success: true, data });
  })
);

router.post(
  '/verify',
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const input = verifyBarcodeSchema.parse(req.body);
    const record = await barcodeService.verifyOrResolveBarcode(input);
    res.status(200).json({ success: true, data: { barcodeRecord: record } });
  })
);

router.post(
  '/:id/report-conflict',
  authenticate,
  authorizeRoles(USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const payload = reportConflictSchema.parse(req.body);
    const record = await barcodeService.reportBarcodeConflict(req.params.id, req.user, payload);
    res.status(200).json({ success: true, data: { barcodeRecord: record } });
  })
);

export default router;
