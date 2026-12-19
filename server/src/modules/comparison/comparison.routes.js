import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as comparisonService from './comparison.service.js';

const router = Router();

router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const query = z
      .object({
        q: z.string().trim().min(1),
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
        radiusKm: z.coerce.number().min(0.5).max(50).default(10),
        limit: z.coerce.number().int().min(1).max(30).default(20),
        includeOutOfStock: z
          .enum(['true', 'false'])
          .optional()
          .transform((v) => v === 'true'),
      })
      .parse(req.query);

    const results = await comparisonService.searchAndCompareProducts(query);
    res.status(200).json({ success: true, data: { results } });
  })
);

router.get(
  '/:productId',
  asyncHandler(async (req, res) => {
    const query = z
      .object({
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
        radiusKm: z.coerce.number().min(0.5).max(50).default(10),
        sort: z.enum(['final_price', 'item_price', 'distance']).default('final_price'),
      })
      .parse(req.query);

    const data = await comparisonService.compareProductPrices({
      productId: req.params.productId,
      ...query,
    });
    res.status(200).json({ success: true, data });
  })
);

export default router;
