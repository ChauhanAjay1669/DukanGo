import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { startTestDatabase, clearDatabase } from './helpers/testDb.js';

process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
const { authenticate, authorizeRoles } = await import('../src/middleware/auth.js');
const { errorHandler } = await import('../src/middleware/errorHandler.js');

describe('Phase 2: Authentication & RBAC', () => {
  const app = createApp();
  const rbacTestApp = express();
  rbacTestApp.get('/admin-only', authenticate, authorizeRoles('ADMIN'), (req, res) => {
    res.json({ success: true, data: { role: req.user.role } });
  });
  rbacTestApp.use(errorHandler);

  let stopDb;

  before(async () => {
    stopDb = await startTestDatabase('dukaango_auth_test');
  });

  after(async () => {
    if (stopDb) await stopDb();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  it('registers a customer, normalizes Indian phone, and hides sensitive fields', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Aarav Sharma',
      phone: '9876543210',
      email: 'aarav@example.com',
      password: 'Password@123',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.phone, '+919876543210');
    assert.equal(res.body.data.user.role, 'CUSTOMER');
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.ok(res.body.data.accessToken);
    assert.ok(res.body.data.refreshToken);
  });

  it('prevents duplicate phone registration and rejects public ADMIN registration', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Rohan',
      phone: '9876543211',
      password: 'Password@123',
    });

    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Rohan 2',
      phone: '+919876543211',
      password: 'Password@123',
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.error.code, 'PHONE_EXISTS');

    const adminRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Fake Admin',
      phone: '9876543212',
      password: 'Password@123',
      role: 'ADMIN',
    });
    assert.equal(adminRes.status, 400);
    assert.equal(adminRes.body.error.code, 'VALIDATION_ERROR');
  });

  it('logs in with phone or email and rejects invalid password', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Kirana Owner',
      phone: '9876543213',
      email: 'vendor@example.com',
      password: 'Password@123',
      role: 'VENDOR',
    });

    const phoneLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: '9876543213',
      password: 'Password@123',
    });
    assert.equal(phoneLogin.status, 200);
    assert.equal(phoneLogin.body.data.user.role, 'VENDOR');

    const emailLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'vendor@example.com',
      password: 'Password@123',
    });
    assert.equal(emailLogin.status, 200);

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: '9876543213',
      password: 'WrongPassword',
    });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('protects /me and enforces RBAC roles', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    assert.equal(unauth.status, 401);

    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Priya',
      phone: '9876543214',
      password: 'Password@123',
      role: 'CUSTOMER',
    });

    const token = reg.body.data.accessToken;
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.name, 'Priya');

    const forbiddenRes = await request(rbacTestApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(forbiddenRes.status, 403);
    assert.equal(forbiddenRes.body.error.code, 'FORBIDDEN');
  });

  it('rotates refresh tokens and revokes on logout', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Delivery Partner',
      phone: '9876543215',
      password: 'Password@123',
      role: 'DELIVERY_PARTNER',
    });

    const oldRefresh = reg.body.data.refreshToken;
    const refreshRes = await request(app).post('/api/v1/auth/refresh').send({
      refreshToken: oldRefresh,
    });
    assert.equal(refreshRes.status, 200);
    const newRefresh = refreshRes.body.data.refreshToken;
    assert.notEqual(newRefresh, oldRefresh);

    // Reusing old refresh token must fail
    const reuseRes = await request(app).post('/api/v1/auth/refresh').send({
      refreshToken: oldRefresh,
    });
    assert.equal(reuseRes.status, 401);
    assert.equal(reuseRes.body.error.code, 'TOKEN_REVOKED');

    // Logout revokes the new refresh token
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${refreshRes.body.data.accessToken}`)
      .send({ refreshToken: newRefresh });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request(app).post('/api/v1/auth/refresh').send({
      refreshToken: newRefresh,
    });
    assert.equal(afterLogout.status, 401);
  });

  it('verifies phone OTP and enforces attempt limits', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'OTP User',
      phone: '9876543216',
      password: 'Password@123',
    });

    const otpReq = await request(app).post('/api/v1/auth/request-otp').send({
      phone: '9876543216',
    });
    assert.equal(otpReq.status, 200);
    const devOtp = otpReq.body.data.devOtp;
    assert.match(devOtp, /^\d{6}$/);

    // Wrong OTP attempt
    const wrongOtp = devOtp === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i += 1) {
      const badRes = await request(app).post('/api/v1/auth/verify-otp').send({
        phone: '9876543216',
        otp: wrongOtp,
      });
      assert.equal(badRes.status, 400);
    }

    // 6th attempt blocked
    const lockedRes = await request(app).post('/api/v1/auth/verify-otp').send({
      phone: '9876543216',
      otp: devOtp,
    });
    assert.equal(lockedRes.status, 429);
    assert.equal(lockedRes.body.error.code, 'OTP_MAX_ATTEMPTS');

    // Request fresh OTP and verify
    const otpReq2 = await request(app).post('/api/v1/auth/request-otp').send({
      phone: '9876543216',
    });
    const okRes = await request(app).post('/api/v1/auth/verify-otp').send({
      phone: '9876543216',
      otp: otpReq2.body.data.devOtp,
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.user.isPhoneVerified, true);
  });
});
