import { Router } from 'express';
import { z } from 'zod';
import { ORDER_STATUS } from '@dukaango/shared-constants';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as orderService from './order.service.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = z
      .object({
        shopId: z.string().optional(),
        status: z.enum(Object.values(ORDER_STATUS)).optional(),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(50).default(20),
      })
      .parse(req.query);

    const data = await orderService.listOrdersForUser(req.user, query);
    res.status(200).json({ success: true, data });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await orderService.getOrderById(req.params.id, req.user);
    res.status(200).json({ success: true, data: { order } });
  })
);

router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        status: z.enum(Object.values(ORDER_STATUS)),
        note: z.string().trim().max(300).optional(),
      })
      .parse(req.body);

    const order = await orderService.updateOrderStatus(req.params.id, req.user, input);
    res.status(200).json({ success: true, data: { order } });
  })
);

export default router;
