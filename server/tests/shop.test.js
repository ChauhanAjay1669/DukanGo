import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { startTestDatabase, clearDatabase } from './helpers/testDb.js';

process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Shop } = await import('../src/models/Shop.js');

describe('Phase 3: Shop Management & Geospatial Discovery', () => {
  const app = createApp();
  let stopDb;

  before(async () => {
    stopDb = await startTestDatabase('dukaango_shop_test');
    await Shop.syncIndexes();
  });

  after(async () => {
    if (stopDb) await stopDb();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  async function registerAndLogin(name, phone, role) {
    const res = await request(app).post('/api/v1/auth/register').send({
      name,
      phone,
      password: 'Password@123',
      role,
    });
    return res.body.data;
  }

  async function createAdminAndLogin() {
    const passwordHash = await bcrypt.hash('AdminPass@123', 10);
    await User.create({
      name: 'Super Admin',
      phone: '+919999999999',
      passwordHash,
      role: 'ADMIN',
      isPhoneVerified: true,
    });
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      identifier: '+919999999999',
      password: 'AdminPass@123',
    });
    return loginRes.body.data.accessToken;
  }

  it('creates shop as PENDING, prevents customer creation, and requires admin approval', async () => {
    const customer = await registerAndLogin('Customer One', '9876543201', 'CUSTOMER');
    const vendor = await registerAndLogin('Vendor One', '9876543202', 'VENDOR');
    const adminToken = await createAdminAndLogin();

    const shopPayload = {
      name: 'Gupta Kirana Store',
      phone: '9876543202',
      categories: ['grocery', 'dairy'],
      address: {
        line1: '12 MG Road',
        city: 'Indore',
        state: 'Madhya Pradesh',
        pincode: '452001',
      },
      location: { latitude: 22.7196, longitude: 75.8577 },
      deliveryRadiusKm: 3,
    };

    // Customer cannot create shop
    const custRes = await request(app)
      .post('/api/v1/shops')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .send(shopPayload);
    assert.equal(custRes.status, 403);

    // Vendor creates shop
    const createRes = await request(app)
      .post('/api/v1/shops')
      .set('Authorization', `Bearer ${vendor.accessToken}`)
      .send(shopPayload);
    assert.equal(createRes.status, 201);
    const shopId = createRes.body.data.shop._id;
    assert.equal(createRes.body.data.shop.verificationStatus, 'PENDING');
    assert.deepEqual(createRes.body.data.shop.location.coordinates, [75.8577, 22.7196]);

    // Unapproved shop is hidden from nearby discovery
    const nearbyBefore = await request(app).get(
      '/api/v1/shops/nearby?lat=22.7196&lng=75.8577&radiusKm=10'
    );
    assert.equal(nearbyBefore.status, 200);
    assert.equal(nearbyBefore.body.data.shops.length, 0);

    // Vendor cannot approve own shop
    const selfApprove = await request(app)
      .patch(`/api/v1/shops/${shopId}/approval`)
      .set('Authorization', `Bearer ${vendor.accessToken}`)
      .send({ status: 'APPROVED' });
    assert.equal(selfApprove.status, 403);

    // Admin approves shop
    const approveRes = await request(app)
      .patch(`/api/v1/shops/${shopId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.shop.verificationStatus, 'APPROVED');

    // Now visible in nearby discovery
    const nearbyAfter = await request(app).get(
      '/api/v1/shops/nearby?lat=22.7196&lng=75.8577&radiusKm=10'
    );
    assert.equal(nearbyAfter.status, 200);
    assert.equal(nearbyAfter.body.data.shops.length, 1);
    assert.equal(nearbyAfter.body.data.shops[0].name, 'Gupta Kirana Store');
  });

  it('filters nearby shops by each shop deliveryRadiusKm and blocks cross-vendor edits', async () => {
    const vendorA = await registerAndLogin('Vendor A', '9876543203', 'VENDOR');
    const vendorB = await registerAndLogin('Vendor B', '9876543204', 'VENDOR');
    const adminToken = await createAdminAndLogin();

    // Shop A at Indore center with 2 km radius
    const shopARes = await request(app)
      .post('/api/v1/shops')
      .set('Authorization', `Bearer ${vendorA.accessToken}`)
      .send({
        name: 'Near Dairy',
        phone: '9876543203',
        categories: ['dairy'],
        address: { line1: '1 Main St', city: 'Indore', state: 'MP', pincode: '452001' },
        location: { latitude: 22.7196, longitude: 75.8577 },
        deliveryRadiusKm: 2,
      });

    // Shop B ~5 km away with 2 km delivery radius (too small to reach customer at center)
    const shopBRes = await request(app)
      .post('/api/v1/shops')
      .set('Authorization', `Bearer ${vendorB.accessToken}`)
      .send({
        name: 'Far Kirana',
        phone: '9876543204',
        categories: ['grocery'],
        address: { line1: '99 Outer Rd', city: 'Indore', state: 'MP', pincode: '452010' },
        location: { latitude: 22.765, longitude: 75.8577 },
        deliveryRadiusKm: 2,
      });

    const shopAId = shopARes.body.data.shop._id;
    const shopBId = shopBRes.body.data.shop._id;

    await request(app)
      .patch(`/api/v1/shops/${shopAId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });
    await request(app)
      .patch(`/api/v1/shops/${shopBId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    // Customer searches with 10 km radius, but Shop B only delivers 2 km -> only Shop A returned
    const nearby = await request(app).get(
      '/api/v1/shops/nearby?lat=22.7196&lng=75.8577&radiusKm=10'
    );
    assert.equal(nearby.status, 200);
    assert.equal(nearby.body.data.shops.length, 1);
    assert.equal(nearby.body.data.shops[0].name, 'Near Dairy');

    // Cross-vendor update must fail
    const crossEdit = await request(app)
      .patch(`/api/v1/shops/${shopAId}`)
      .set('Authorization', `Bearer ${vendorB.accessToken}`)
      .send({ name: 'Hacked Name' });
    assert.equal(crossEdit.status, 403);
  });
});
