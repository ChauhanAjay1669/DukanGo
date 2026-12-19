import crypto from 'crypto';
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { startTestDatabase, clearDatabase } from './helpers/testDb.js';

process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Shop } = await import('../src/models/Shop.js');
const { Product } = await import('../src/models/Product.js');
const { ProductBarcode } = await import('../src/models/ProductBarcode.js');
const { VendorListing } = await import('../src/models/VendorListing.js');

describe('Phases 9-13 E2E: Cart, Checkout, Payments, Delivery OTP, Invoice & Review', () => {
  const app = createApp();
  let stopDb;

  before(async () => {
    stopDb = await startTestDatabase('dukaango_e2e_test');
    await Promise.all([
      Shop.syncIndexes(),
      Product.syncIndexes(),
      ProductBarcode.syncIndexes(),
      VendorListing.syncIndexes(),
    ]);
  });

  after(async () => {
    if (stopDb) await stopDb();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  it('executes full end-to-end marketplace flow + negative security & stock cases', async () => {
    // 1. Setup Admin, Vendor, Customer, Delivery Partner
    const adminHash = await bcrypt.hash('AdminPass@123', 10);
    await User.create({
      name: 'Admin',
      phone: '+919999999900',
      passwordHash: adminHash,
      role: 'ADMIN',
      isPhoneVerified: true,
    });
    const adminToken = (
      await request(app).post('/api/v1/auth/login').send({
        identifier: '+919999999900',
        password: 'AdminPass@123',
      })
    ).body.data.accessToken;

    const vendorToken = (
      await request(app).post('/api/v1/auth/register').send({
        name: 'Ramesh Kirana',
        phone: '9876500001',
        password: 'Password@123',
        role: 'VENDOR',
      })
    ).body.data.accessToken;

    const customerToken = (
      await request(app).post('/api/v1/auth/register').send({
        name: 'Sneha Customer',
        phone: '9876500002',
        password: 'Password@123',
        role: 'CUSTOMER',
      })
    ).body.data.accessToken;

    const partner1Token = (
      await request(app).post('/api/v1/auth/register').send({
        name: 'Vikram Rider',
        phone: '9876500003',
        password: 'Password@123',
        role: 'DELIVERY_PARTNER',
      })
    ).body.data.accessToken;

    const partner2Token = (
      await request(app).post('/api/v1/auth/register').send({
        name: 'Other Rider',
        phone: '9876500004',
        password: 'Password@123',
        role: 'DELIVERY_PARTNER',
      })
    ).body.data.accessToken;

    // 2. Category + Shop + Admin approval
    const categoryId = (
      await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Grocery', slug: 'grocery' })
    ).body.data.category._id;

    const shopId = (
      await request(app)
        .post('/api/v1/shops')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Ramesh Supermart',
          phone: '9876500001',
          categories: ['grocery'],
          address: { line1: '50 Palasia', city: 'Indore', state: 'MP', pincode: '452001' },
          location: { latitude: 22.7196, longitude: 75.8577 },
          deliveryRadiusKm: 3,
          deliveryConfig: { baseDeliveryFeePaise: 2000, freeDeliveryAbovePaise: 50000 },
        })
    ).body.data.shop._id;

    await request(app)
      .patch(`/api/v1/shops/${shopId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    // 3. Barcode register + Vendor Listing (stock = 5, price = ₹50)
    const prodRes = await request(app)
      .post('/api/v1/barcodes/register')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        barcode: '8901262010016',
        shopId,
        name: 'Aashirvaad Atta',
        brand: 'Aashirvaad',
        categoryId,
        packageSize: '1',
        unit: 'kg',
      });
    const productId = prodRes.body.data.product._id;

    const listingId = (
      await request(app)
        .post('/api/v1/vendor-listings')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          shopId,
          productId,
          sellingPricePaise: 5000,
          stockQuantity: 5,
        })
    ).body.data.listing._id;

    // 4. Customer saves address (inside radius) and far address (outside radius)
    const nearAddrId = (
      await request(app)
        .post('/api/v1/addresses')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          label: 'Home',
          line1: '101 Near Palasia',
          city: 'Indore',
          state: 'MP',
          pincode: '452001',
          latitude: 22.7205,
          longitude: 75.8585,
          isDefault: true,
        })
    ).body.data.address._id;

    const farAddrId = (
      await request(app)
        .post('/api/v1/addresses')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          label: 'Far',
          line1: '999 Highway',
          city: 'Indore',
          state: 'MP',
          pincode: '452010',
          latitude: 22.85,
          longitude: 75.95,
        })
    ).body.data.address._id;

    // 5. Customer adds 2 units to cart
    const addCart = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ listingId, quantity: 2 });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.body.data.cart.subtotalPaise, 10000);
    assert.equal(addCart.body.data.cart.deliveryFeePaise, 2000);
    assert.equal(addCart.body.data.cart.totalPaise, 12000);

    // Negative test: Checkout to address outside delivery radius fails
    const farCheckout = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ addressId: farAddrId, paymentMethod: 'RAZORPAY' });
    assert.equal(farCheckout.status, 400);
    assert.equal(farCheckout.body.error.code, 'OUTSIDE_DELIVERY_RADIUS');

    // 6. Successful Checkout with idempotencyKey
    const checkoutRes = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        addressId: nearAddrId,
        paymentMethod: 'RAZORPAY',
        idempotencyKey: 'idem-key-001',
      });
    assert.equal(checkoutRes.status, 201);
    const orderId = checkoutRes.body.data.order._id;
    const deliveryId = checkoutRes.body.data.deliveryId;
    const deliveryOtp = checkoutRes.body.data.devDeliveryOtp;

    // Duplicate checkout with same idempotencyKey returns replay without deducting stock twice
    const replayRes = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        addressId: nearAddrId,
        paymentMethod: 'RAZORPAY',
        idempotencyKey: 'idem-key-001',
      });
    assert.equal(replayRes.status, 200);
    assert.equal(replayRes.body.data.idempotentReplay, true);

    // Stock should be 5 - 2 = 3
    const listingAfterOrder = await VendorListing.findById(listingId);
    assert.equal(listingAfterOrder.stockQuantity, 3);

    // 7. Razorpay Payment create & HMAC signature verify -> generates Invoice
    const payCreate = await request(app)
      .post('/api/v1/payments/create')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId });
    assert.equal(payCreate.status, 200);
    const { razorpayOrderId } = payCreate.body.data;
    const razorpayPaymentId = 'pay_test_12345';
    const sig = crypto
      .createHmac('sha256', 'dev_razorpay_secret_for_testing_only')
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const payVerify = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ razorpayOrderId, razorpayPaymentId, razorpaySignature: sig });
    assert.equal(payVerify.status, 200);
    assert.equal(payVerify.body.data.order.paymentStatus, 'PAID');
    const invoiceId = payVerify.body.data.invoice._id;

    // Duplicate webhook is ignored safely
    const webhookBody = { eventId: 'evt_001', event: 'payment.captured', razorpayOrderId };
    const webhookSig = crypto
      .createHmac('sha256', 'dev_razorpay_webhook_secret')
      .update(JSON.stringify(webhookBody))
      .digest('hex');
    const wh1 = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_001')
      .send(webhookBody);
    assert.equal(wh1.status, 200);
    const wh2 = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_001')
      .send(webhookBody);
    assert.equal(wh2.body.data.duplicateWebhook, true);

    // 8. Vendor processes order: ACCEPTED -> PREPARING -> READY
    for (const nextStatus of ['ACCEPTED', 'PREPARING', 'READY']) {
      const sRes = await request(app)
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({ status: nextStatus });
      assert.equal(sRes.status, 200);
    }

    // 9. Delivery Partner 1 accepts & delivers with OTP; Partner 2 is blocked
    const assignRes = await request(app)
      .post('/api/v1/deliveries/assign')
      .set('Authorization', `Bearer ${partner1Token}`)
      .send({ deliveryId });
    assert.equal(assignRes.status, 200);

    const otherPartnerBlocked = await request(app)
      .patch(`/api/v1/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${partner2Token}`)
      .send({ status: 'PICKED_UP' });
    assert.equal(otherPartnerBlocked.status, 403);

    await request(app)
      .patch(`/api/v1/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${partner1Token}`)
      .send({ status: 'PICKED_UP' });

    const otpVerify = await request(app)
      .post(`/api/v1/deliveries/${deliveryId}/verify-otp`)
      .set('Authorization', `Bearer ${partner1Token}`)
      .send({ otp: deliveryOtp });
    assert.equal(otpVerify.status, 200);
    assert.equal(otpVerify.body.data.order.status, 'DELIVERED');

    // 10. Download Invoice HTML
    const invHtml = await request(app)
      .get(`/api/v1/invoices/${invoiceId}/download`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(invHtml.status, 200);
    assert.match(invHtml.text, /Aashirvaad Atta/);

    // 11. Customer submits review & Admin monitors overview
    const revRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId, rating: 5, comment: 'Fast delivery and fresh atta!' });
    assert.equal(revRes.status, 201);

    const adminOverview = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminOverview.status, 200);
    assert.equal(adminOverview.body.data.totalOrders, 1);
    assert.equal(adminOverview.body.data.totalRevenuePaise, 12000);
  });
});
