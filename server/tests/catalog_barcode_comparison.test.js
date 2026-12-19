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

describe('Phases 4-7: Central Catalog, Smart Barcode, Inventory & Price Comparison', () => {
  const app = createApp();
  let stopDb;

  before(async () => {
    stopDb = await startTestDatabase('dukaango_catalog_test');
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

  async function setupVendorsAndAdmin() {
    const adminHash = await bcrypt.hash('AdminPass@123', 10);
    await User.create({
      name: 'Admin',
      phone: '+919999999990',
      passwordHash: adminHash,
      role: 'ADMIN',
      isPhoneVerified: true,
    });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: '+919999999990',
      password: 'AdminPass@123',
    });
    const adminToken = adminLogin.body.data.accessToken;

    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Dairy', slug: 'dairy' });
    const categoryId = catRes.body.data.category._id;

    const v1 = await request(app).post('/api/v1/auth/register').send({
      name: 'Shop A Owner',
      phone: '9876541111',
      password: 'Password@123',
      role: 'VENDOR',
    });
    const v2 = await request(app).post('/api/v1/auth/register').send({
      name: 'Shop B Owner',
      phone: '9876542222',
      password: 'Password@123',
      role: 'VENDOR',
    });

    const s1 = await request(app)
      .post('/api/v1/shops')
      .set('Authorization', `Bearer ${v1.body.data.accessToken}`)
      .send({
        name: 'Shop A Dairy',
        phone: '9876541111',
        categories: ['dairy'],
        address: { line1: '10 MG Rd', city: 'Indore', state: 'MP', pincode: '452001' },
        location: { latitude: 22.7196, longitude: 75.8577 },
        deliveryRadiusKm: 5,
        deliveryConfig: { baseDeliveryFeePaise: 1500, freeDeliveryAbovePaise: 50000 },
      });

    const s2 = await request(app)
      .post('/api/v1/shops')
      .set('Authorization', `Bearer ${v2.body.data.accessToken}`)
      .send({
        name: 'Shop B Kirana',
        phone: '9876542222',
        categories: ['dairy'],
        address: { line1: '20 MG Rd', city: 'Indore', state: 'MP', pincode: '452001' },
        location: { latitude: 22.7205, longitude: 75.8585 },
        deliveryRadiusKm: 5,
        deliveryConfig: { baseDeliveryFeePaise: 1000, freeDeliveryAbovePaise: 50000 },
      });

    const shopAId = s1.body.data.shop._id;
    const shopBId = s2.body.data.shop._id;

    await request(app)
      .patch(`/api/v1/shops/${shopAId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });
    await request(app)
      .patch(`/api/v1/shops/${shopBId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    return {
      adminToken,
      categoryId,
      vendorAToken: v1.body.data.accessToken,
      vendorBToken: v2.body.data.accessToken,
      shopAId,
      shopBId,
    };
  }

  it('runs complete barcode registration, reuse, duplicate prevention, conflict detection, and price comparison', async () => {
    const { adminToken, categoryId, vendorAToken, vendorBToken, shopAId, shopBId } =
      await setupVendorsAndAdmin();

    const validBarcode = '8901262010016';

    // 1. Reject invalid barcode check digit
    const invalidLookup = await request(app)
      .get('/api/v1/barcodes/8901262010019/lookup')
      .set('Authorization', `Bearer ${vendorAToken}`);
    assert.equal(invalidLookup.status, 400);
    assert.equal(invalidLookup.body.error.code, 'INVALID_BARCODE');

    // 2. First shop scans new barcode -> PRODUCT_NOT_FOUND
    const firstLookup = await request(app)
      .get(`/api/v1/barcodes/${validBarcode}/lookup?shopId=${shopAId}`)
      .set('Authorization', `Bearer ${vendorAToken}`);
    assert.equal(firstLookup.status, 200);
    assert.equal(firstLookup.body.data.status, 'PRODUCT_NOT_FOUND');

    // 3. First shop registers product centrally
    const regRes = await request(app)
      .post('/api/v1/barcodes/register')
      .set('Authorization', `Bearer ${vendorAToken}`)
      .send({
        barcode: validBarcode,
        shopId: shopAId,
        name: 'Amul Taaza Milk',
        brand: 'Amul',
        categoryId,
        variant: 'Taaza',
        packageSize: '500',
        unit: 'ml',
      });
    assert.equal(regRes.status, 201);
    const productId = regRes.body.data.product._id;
    const barcodeId = regRes.body.data.barcodeRecord._id;

    // Admin verifies barcode
    await request(app)
      .post('/api/v1/barcodes/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ barcodeId, verificationStatus: 'VERIFIED' });

    // 4. Shop A adds its own price (₹28 = 2800 paise) and stock (50)
    const listA = await request(app)
      .post('/api/v1/vendor-listings')
      .set('Authorization', `Bearer ${vendorAToken}`)
      .send({
        shopId: shopAId,
        productId,
        sellingPricePaise: 2800,
        mrpPaise: 2900,
        stockQuantity: 50,
      });
    assert.equal(listA.status, 201);

    // 5. Same shop scans again -> finds existingListing, duplicate listing prevented
    const repeatLookup = await request(app)
      .get(`/api/v1/barcodes/${validBarcode}/lookup?shopId=${shopAId}`)
      .set('Authorization', `Bearer ${vendorAToken}`);
    assert.equal(repeatLookup.status, 200);
    assert.equal(repeatLookup.body.data.status, 'PRODUCT_FOUND');
    assert.ok(repeatLookup.body.data.existingListing);

    const dupListing = await request(app)
      .post('/api/v1/vendor-listings')
      .set('Authorization', `Bearer ${vendorAToken}`)
      .send({
        shopId: shopAId,
        productId,
        sellingPricePaise: 2800,
        stockQuantity: 10,
      });
    assert.equal(dupListing.status, 409);
    assert.equal(dupListing.body.error.code, 'LISTING_EXISTS');

    // 6. Second shop scans same barcode -> reuses same central product & sets independent price ₹27
    const secondLookup = await request(app)
      .get(`/api/v1/barcodes/${validBarcode}/lookup?shopId=${shopBId}`)
      .set('Authorization', `Bearer ${vendorBToken}`);
    assert.equal(secondLookup.status, 200);
    assert.equal(secondLookup.body.data.product._id, productId);
    assert.equal(secondLookup.body.data.existingListing, null);

    const listB = await request(app)
      .post('/api/v1/vendor-listings')
      .set('Authorization', `Bearer ${vendorBToken}`)
      .send({
        shopId: shopBId,
        productId,
        sellingPricePaise: 2700,
        stockQuantity: 20,
      });
    assert.equal(listB.status, 201);

    // 7. Conflicting product details on same barcode triggers conflict without overwriting
    const conflictRes = await request(app)
      .post('/api/v1/barcodes/register')
      .set('Authorization', `Bearer ${vendorBToken}`)
      .send({
        barcode: validBarcode,
        shopId: shopBId,
        name: 'Amul Taaza Milk',
        brand: 'Amul',
        categoryId,
        variant: 'Taaza',
        packageSize: '1',
        unit: 'litre',
      });
    assert.equal(conflictRes.status, 409);
    assert.equal(conflictRes.body.error.code, 'POSSIBLE_PRODUCT_CONFLICT');

    // Admin sees conflict in /barcodes/conflicts
    const conflictsList = await request(app)
      .get('/api/v1/barcodes/conflicts')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(conflictsList.status, 200);
    assert.equal(conflictsList.body.data.conflicts.length, 1);

    // 8. Different package size (1 litre) without conflicting barcode creates separate central product
    const oneLitreRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${vendorAToken}`)
      .send({
        name: 'Amul Taaza Milk',
        brand: 'Amul',
        categoryId,
        variant: 'Taaza',
        packageSize: '1',
        unit: 'litre',
      });
    assert.equal(oneLitreRes.status, 201);
    assert.notEqual(oneLitreRes.body.data.product._id, productId);

    // 9. Customer price comparison returns Shop B (₹27 + ₹10 = ₹37) before Shop A (₹28 + ₹15 = ₹43)
    const compareRes = await request(app).get(
      `/api/v1/comparison/${productId}?lat=22.7196&lng=75.8577&sort=final_price`
    );
    assert.equal(compareRes.status, 200);
    assert.equal(compareRes.body.data.offers.length, 2);
    assert.equal(compareRes.body.data.offers[0].shopName, 'Shop B Kirana');
    assert.equal(compareRes.body.data.offers[0].effectivePricePaise, 2700);
    assert.equal(compareRes.body.data.offers[0].finalPayablePaise, 3700);
    assert.equal(compareRes.body.data.offers[1].shopName, 'Shop A Dairy');
    assert.equal(compareRes.body.data.offers[1].finalPayablePaise, 4300);

    // 10. Bulk upsert updates Shop A price & stock without creating duplicate
    const bulkRes = await request(app)
      .post('/api/v1/vendor-listings/bulk')
      .set('Authorization', `Bearer ${vendorAToken}`)
      .send({
        shopId: shopAId,
        items: [{ productId, sellingPricePaise: 2600, stockQuantity: 45 }],
      });
    assert.equal(bulkRes.status, 200);
    assert.equal(bulkRes.body.data.results[0].status, 'UPDATED');
  });
});
