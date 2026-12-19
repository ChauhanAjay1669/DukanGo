import { Router } from 'express';
import { z } from 'zod';
import { USER_ROLES } from '@dukaango/shared-constants';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as cartService from './cart.service.js';

const router = Router();
router.use(authenticate, authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const cart = await cartService.getHydratedCart(req.user._id);
    res.status(200).json({ success: true, data: { cart } });
  })
);

router.post(
  '/items',
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        listingId: z.string().min(1),
        quantity: z.number().int().min(1).max(100).default(1),
        replaceCart: z.boolean().default(false),
      })
      .parse(req.body);

    const cart = await cartService.addCartItem(req.user._id, input);
    res.status(200).json({ success: true, data: { cart } });
  })
);

router.patch(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const { quantity } = z.object({ quantity: z.number().int().min(0).max(100) }).parse(req.body);
    const cart = await cartService.updateCartItemQuantity(req.user._id, req.params.id, quantity);
    res.status(200).json({ success: true, data: { cart } });
  })
);

router.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const cart = await cartService.removeCartItem(req.user._id, req.params.id);
    res.status(200).json({ success: true, data: { cart } });
  })
);

export default router;
