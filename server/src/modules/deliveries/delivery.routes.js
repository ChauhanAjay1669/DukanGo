import { Router } from 'express';
import { z } from 'zod';
import { ORDER_STATUS, USER_ROLES } from '@dukaango/shared-constants';
import { Delivery } from '../../models/Delivery.js';
import { Order } from '../../models/Order.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(authenticate);

router.get(
  '/available',
  authorizeRoles(USER_ROLES.DELIVERY_PARTNER, USER_ROLES.ADMIN),
  asyncHandler(async (_req, res) => {
    const deliveries = await Delivery.find({ status: 'AVAILABLE' })
      .populate('shopId', 'name address location')
      .populate('orderId', 'orderNumber deliveryAddress totalPaise status')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { deliveries } });
  })
);

router.get(
  '/my-assignments',
  authorizeRoles(USER_ROLES.DELIVERY_PARTNER),
  asyncHandler(async (req, res) => {
    const deliveries = await Delivery.find({ partnerId: req.user._id })
      .populate('shopId', 'name address phone')
      .populate('orderId', 'orderNumber deliveryAddress totalPaise status')
      .sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: { deliveries } });
  })
);

router.post(
  '/assign',
  authorizeRoles(USER_ROLES.DELIVERY_PARTNER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { deliveryId, partnerId } = z
      .object({
        deliveryId: z.string().min(1),
        partnerId: z.string().optional(),
      })
      .parse(req.body);

    const assignedPartnerId =
      req.user.role === USER_ROLES.DELIVERY_PARTNER ? req.user._id : partnerId;

    if (!assignedPartnerId) {
      throw new AppError('partnerId is required', 400, 'PARTNER_ID_REQUIRED');
    }

    const delivery = await Delivery.findOneAndUpdate(
      { _id: deliveryId, status: 'AVAILABLE' },
      { status: 'ASSIGNED', partnerId: assignedPartnerId, assignedAt: new Date() },
      { new: true }
    );

    if (!delivery) {
      throw new AppError('Delivery is no longer available', 409, 'DELIVERY_UNAVAILABLE');
    }

    res.status(200).json({ success: true, data: { delivery } });
  })
);

router.patch(
  '/:id/status',
  authorizeRoles(USER_ROLES.DELIVERY_PARTNER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { status } = z
      .object({
        status: z.enum(['PICKED_UP', 'OUT_FOR_DELIVERY', 'FAILED']),
      })
      .parse(req.body);

    const delivery = await Delivery.findById(req.params.id);
    if (!delivery) {
      throw new AppError('Delivery not found', 404, 'DELIVERY_NOT_FOUND');
    }

    if (
      req.user.role === USER_ROLES.DELIVERY_PARTNER &&
      (!delivery.partnerId || !delivery.partnerId.equals(req.user._id))
    ) {
      throw new AppError('You cannot access another partner delivery', 403, 'FORBIDDEN');
    }

    delivery.status = status;
    if (status === 'PICKED_UP') delivery.pickedUpAt = new Date();
    await delivery.save();

    const orderStatus =
      status === 'PICKED_UP'
        ? ORDER_STATUS.PICKED_UP
        : status === 'OUT_FOR_DELIVERY'
          ? ORDER_STATUS.OUT_FOR_DELIVERY
          : ORDER_STATUS.DELIVERY_FAILED;

    await Order.findByIdAndUpdate(delivery.orderId, {
      status: orderStatus,
      $push: { statusHistory: { status: orderStatus, changedBy: req.user._id } },
    });

    res.status(200).json({ success: true, data: { delivery } });
  })
);

router.post(
  '/:id/verify-otp',
  authorizeRoles(USER_ROLES.DELIVERY_PARTNER, USER_ROLES.VENDOR, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { otp } = z.object({ otp: z.string().regex(/^\d{6}$/) }).parse(req.body);

    const delivery = await Delivery.findById(req.params.id).select('+deliveryOtp');
    if (!delivery) {
      throw new AppError('Delivery not found', 404, 'DELIVERY_NOT_FOUND');
    }

    if (
      req.user.role === USER_ROLES.DELIVERY_PARTNER &&
      (!delivery.partnerId || !delivery.partnerId.equals(req.user._id))
    ) {
      throw new AppError('You cannot verify another partner delivery', 403, 'FORBIDDEN');
    }

    if (delivery.deliveryOtp !== otp) {
      throw new AppError('Invalid delivery OTP', 400, 'INVALID_DELIVERY_OTP');
    }

    delivery.otpVerified = true;
    delivery.status = 'DELIVERED';
    delivery.deliveredAt = new Date();
    await delivery.save();

    const order = await Order.findById(delivery.orderId);
    order.status = ORDER_STATUS.DELIVERED;
    if (order.paymentMethod === 'COD') {
      order.paymentStatus = 'PAID';
    }
    order.statusHistory.push({
      status: ORDER_STATUS.DELIVERED,
      changedBy: req.user._id,
      note: 'Delivered with OTP verification',
    });
    await order.save();

    res.status(200).json({ success: true, data: { delivery, order } });
  })
);

export default router;
