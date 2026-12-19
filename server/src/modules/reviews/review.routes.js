import { Router } from 'express';
import { z } from 'zod';
import { ORDER_STATUS, USER_ROLES } from '@dukaango/shared-constants';
import { Order } from '../../models/Order.js';
import { Review } from '../../models/Review.js';
import { Shop } from '../../models/Shop.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();

router.get(
  '/shop/:shopId',
  asyncHandler(async (req, res) => {
    const reviews = await Review.find({ shopId: req.params.shopId, isVisible: true })
      .populate('customerId', 'name')
      .sort({ createdAt: -1 })
      .limit(50);
    res.status(200).json({ success: true, data: { reviews } });
  })
);

router.post(
  '/',
  authenticate,
  authorizeRoles(USER_ROLES.CUSTOMER),
  asyncHandler(async (req, res) => {
    const { orderId, rating, comment } = z
      .object({
        orderId: z.string().min(1),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().max(600).default(''),
      })
      .parse(req.body);

    const order = await Order.findById(orderId);
    if (!order || !order.customerId.equals(req.user._id)) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }
    if (order.status !== ORDER_STATUS.DELIVERED) {
      throw new AppError('You can only review delivered orders', 400, 'ORDER_NOT_DELIVERED');
    }

    const existing = await Review.findOne({ orderId: order._id });
    if (existing) {
      throw new AppError('Order already reviewed', 409, 'REVIEW_EXISTS');
    }

    const review = await Review.create({
      orderId: order._id,
      customerId: req.user._id,
      shopId: order.shopId,
      rating,
      comment,
    });

    const stats = await Review.aggregate([
      { $match: { shopId: order.shopId, isVisible: true } },
      {
        $group: {
          _id: '$shopId',
          avg: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    if (stats.length > 0) {
      await Shop.findByIdAndUpdate(order.shopId, {
        ratingAverage: Number(stats[0].avg.toFixed(2)),
        ratingCount: stats[0].count,
      });
    }

    res.status(201).json({ success: true, data: { review } });
  })
);

export default router;
