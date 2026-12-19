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
const { VendorListing } = await import('../src/models/VendorListing.js');

describe('Real-Time Shelf Stock Alerts, Store Pickup & Price Bargaining', () => {
  const app = createApp();
  let stopDb;

  before(async () => {
    stopDb = await startTestDatabase('dukaango_shelf_bargain_test');
    await Promise.all([Shop.syncIndexes(), Product.syncIndexes(), VendorListing.syncIndexes()]);
  });

  after(async () => {
    if (stopDb) await stopDb();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  it('supports restock alerts, store pickup (₹0 fee), bulk tiers, and counter-offer bargaining', async () => {
    const adminHash = await bcrypt.hash('AdminPass@123', 10);
    await User.create({
      name: 'Admin',
      phone: '+919999999888',
      passwordHash: adminHash,
      role: 'ADMIN',
      isPhoneVerified: true,
    });
    const adminToken = (
      await request(app).post('/api/v1/auth/login').send({
        identifier: '+919999999888',
        password: 'AdminPass@123',
      })
    ).body.data.accessToken;

    const vendorToken = (
      await request(app).post('/api/v1/auth/register').send({
        name: 'Kirana Seller',
        phone: '9876599001',
        password: 'Password@123',
        role: 'VENDOR',
      })
    ).body.data.accessToken;

    const customerToken = (
      await request(app).post('/api/v1/auth/register').send({
        name: 'Bargain Buyer',
        phone: '9876599002',
        password: 'Password@123',
        role: 'CUSTOMER',
      })
    ).body.data.accessToken;

    const categoryId = (
      await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Dairy', slug: 'dairy' })
    ).body.data.category._id;

    const shopId = (
      await request(app)
        .post('/api/v1/shops')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Local Shelf Mart',
          phone: '9876599001',
          categories: ['dairy'],
          address: { line1: '5 MG Road', city: 'Indore', state: 'MP', pincode: '452001' },
          location: { latitude: 22.7196, longitude: 75.8577 },
          deliveryRadiusKm: 4,
          deliveryConfig: { baseDeliveryFeePaise: 2500, freeDeliveryAbovePaise: 100000 },
        })
    ).body.data.shop._id;

    await request(app)
      .patch(`/api/v1/shops/${shopId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    const productId = (
      await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Paneer Pack',
          brand: 'Amul',
          categoryId,
          packageSize: '200',
          unit: 'gram',
        })
    ).body.data.product._id;

    // 1. Vendor lists item initially OUT OF STOCK (0), with bulk tier (5+ => ₹75)
    const listingId = (
      await request(app)
        .post('/api/v1/vendor-listings')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          shopId,
          productId,
          sellingPricePaise: 9000,
          bulkTiers: [{ minQuantity: 5, unitPricePaise: 7500 }],
          stockQuantity: 0,
        })
    ).body.data.listing._id;

    // 2. Customer subscribes to restock alert
    const alertRes = await request(app)
      .post('/api/v1/stock-alerts')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ listingId });
    assert.equal(alertRes.status, 201);
    assert.equal(alertRes.body.data.alert.status, 'ACTIVE');

    // 3. Vendor restocks to 10 units -> StockAlert automatically turns NOTIFIED
    await request(app)
      .patch(`/api/v1/vendor-listings/${listingId}/stock`)
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({ stockQuantity: 10 });

    const myAlerts = await request(app)
      .get('/api/v1/stock-alerts/my')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(myAlerts.body.data.alerts[0].status, 'NOTIFIED');

    // 4. Customer proposes a bargain price (₹70/unit for 3 units, near-expiry reason)
    const offerRes = await request(app)
      .post('/api/v1/offers')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        listingId,
        quantity: 3,
        proposedUnitPricePaise: 7000,
        reason: 'NEAR_EXPIRY',
      });
    assert.equal(offerRes.status, 201);
    const offerId = offerRes.body.data.offer._id;

    // 5. Vendor counters with ₹78/unit
    const counterRes = await request(app)
      .patch(`/api/v1/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({ action: 'COUNTER', counterUnitPricePaise: 7800 });
    assert.equal(counterRes.status, 200);
    assert.equal(counterRes.body.data.offer.status, 'COUNTERED');

    // 6. Customer accepts counter-offer
    const acceptRes = await request(app)
      .patch(`/api/v1/offers/${offerId}/accept-counter`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.data.offer.status, 'ACCEPTED');

    // 7. Customer adds 3 units to cart & checks out with STORE_PICKUP (₹0 delivery fee + negotiated ₹78/unit = ₹234)
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ listingId, quantity: 3 });

    const checkoutRes = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        deliveryMode: 'STORE_PICKUP',
        paymentMethod: 'COD',
      });
    assert.equal(checkoutRes.status, 201);
    assert.equal(checkoutRes.body.data.order.deliveryFeePaise, 0);
    assert.equal(checkoutRes.body.data.order.subtotalPaise, 23400);
    assert.equal(checkoutRes.body.data.order.totalPaise, 23400);
  });
});
