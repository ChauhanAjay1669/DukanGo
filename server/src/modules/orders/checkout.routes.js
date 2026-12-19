import { Router } from 'express';
import { z } from 'zod';
import { DELIVERY_MODES, USER_ROLES } from '@dukaango/shared-constants';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as orderService from './order.service.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        addressId: z.string().min(1).optional(),
        paymentMethod: z.enum(['COD', 'RAZORPAY']),
        deliveryMode: z
          .enum(Object.values(DELIVERY_MODES))
          .default(DELIVERY_MODES.PLATFORM_DELIVERY),
        idempotencyKey: z.string().trim().min(4).max(100).optional(),
      })
      .parse(req.body);

    const data = await orderService.checkoutCart(req.user, input);
    res.status(data.idempotentReplay ? 200 : 201).json({ success: true, data });
  })
);

export default router;
