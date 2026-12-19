import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { USER_ROLES } from '@dukaango/shared-constants';
import { Order } from '../../models/Order.js';
import { Payment } from '../../models/Payment.js';
import { Shop } from '../../models/Shop.js';
import { User } from '../../models/User.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { generateInvoiceForOrder } from '../orders/order.service.js';

function getRazorpaySecret() {
  return process.env.RAZORPAY_KEY_SECRET || 'dev_razorpay_secret_for_testing_only';
}

function getWebhookSecret() {
  return process.env.RAZORPAY_WEBHOOK_SECRET || 'dev_razorpay_webhook_secret';
}

const router = Router();

router.post(
  '/create',
  authenticate,
  authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { orderId } = z.object({ orderId: z.string().min(1) }).parse(req.body);
    const order = await Order.findById(orderId);
    if (!order || !order.customerId.equals(req.user._id)) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    let payment = await Payment.findOne({ orderId: order._id });
    if (!payment) {
      payment = await Payment.create({
        orderId: order._id,
        customerId: req.user._id,
        method: order.paymentMethod,
        amountPaise: order.totalPaise,
        status: 'CREATED',
      });
    }

    if (!payment.razorpayOrderId) {
      payment.razorpayOrderId = `order_dg_${crypto.randomBytes(6).toString('hex')}`;
      await payment.save();
    }

    res.status(200).json({
      success: true,
      data: {
        paymentId: payment._id,
        razorpayOrderId: payment.razorpayOrderId,
        amountPaise: payment.amountPaise,
        currency: payment.currency,
      },
    });
  })
);

router.post(
  '/verify',
  authenticate,
  authorizeRoles(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = z
      .object({
        razorpayOrderId: z.string().min(1),
        razorpayPaymentId: z.string().min(1),
        razorpaySignature: z.string().min(1),
      })
      .parse(req.body);

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment || !payment.customerId.equals(req.user._id)) {
      throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
    }

    if (payment.status === 'PAID') {
      return res.status(200).json({ success: true, data: { payment, alreadyPaid: true } });
    }

    const expectedSignature = crypto
      .createHmac('sha256', getRazorpaySecret())
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      payment.status = 'FAILED';
      await payment.save();
      throw new AppError('Invalid payment signature', 400, 'INVALID_PAYMENT_SIGNATURE');
    }

    payment.status = 'PAID';
    payment.razorpayPaymentId = razorpayPaymentId;
    await payment.save();

    const order = await Order.findById(payment.orderId);
    order.paymentStatus = 'PAID';
    await order.save();

    const [shop, customer] = await Promise.all([
      Shop.findById(order.shopId),
      User.findById(order.customerId),
    ]);
    const invoice = await generateInvoiceForOrder(order, shop, customer);

    res.status(200).json({ success: true, data: { payment, order, invoice } });
  })
);

router.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    const eventId = req.headers['x-razorpay-event-id'] || req.body?.eventId;

    if (!signature || !eventId) {
      throw new AppError('Missing webhook signature or event ID', 400, 'INVALID_WEBHOOK');
    }

    const expectedSig = crypto
      .createHmac('sha256', getWebhookSecret())
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (expectedSig !== signature) {
      throw new AppError('Invalid webhook signature', 401, 'INVALID_WEBHOOK_SIGNATURE');
    }

    const { razorpayOrderId, razorpayPaymentId, event } = req.body;
    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) {
      return res.status(200).json({ success: true, data: { ignored: true } });
    }

    if (payment.processedWebhookEventIds.includes(String(eventId))) {
      return res.status(200).json({ success: true, data: { duplicateWebhook: true } });
    }

    payment.processedWebhookEventIds.push(String(eventId));
    if (event === 'payment.captured') {
      payment.status = 'PAID';
      if (razorpayPaymentId) payment.razorpayPaymentId = razorpayPaymentId;
      await Order.findByIdAndUpdate(payment.orderId, { paymentStatus: 'PAID' });
    } else if (event === 'payment.failed') {
      payment.status = 'FAILED';
      await Order.findByIdAndUpdate(payment.orderId, { paymentStatus: 'FAILED' });
    }

    await payment.save();
    res.status(200).json({ success: true, data: { processed: true } });
  })
);

router.post(
  '/:id/refund',
  authenticate,
  authorizeRoles(USER_ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      throw new AppError('Payment not found', 404, 'PAYMENT_NOT_FOUND');
    }
    if (payment.status !== 'PAID') {
      throw new AppError('Only paid transactions can be refunded', 400, 'INVALID_REFUND_STATE');
    }

    payment.status = 'REFUNDED';
    payment.refundId = `rfnd_${crypto.randomBytes(6).toString('hex')}`;
    payment.refundAmountPaise = payment.amountPaise;
    await payment.save();

    await Order.findByIdAndUpdate(payment.orderId, {
      paymentStatus: 'REFUNDED',
      status: 'REFUNDED',
    });

    res.status(200).json({ success: true, data: { payment } });
  })
);

export default router;
