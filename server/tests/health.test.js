import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');

describe('Phase 1: Health & Error Handling', () => {
  const app = createApp();

  it('GET /api/v1/health returns service status and metadata', async () => {
    const res = await request(app).get('/api/v1/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.service, 'dukaango-api');
    assert.equal(res.body.data.tagline, 'Har Dukaan, Ab Online!');
    assert.equal(res.body.data.status, 'ok');
    assert.equal(res.body.data.environment, 'test');
    assert.ok(typeof res.body.data.uptimeSeconds === 'number');
    assert.ok(res.body.data.timestamp);
  });

  it('GET /api/v1/non-existent returns structured 404 error', async () => {
    const res = await request(app).get('/api/v1/non-existent');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'NOT_FOUND');
    assert.match(res.body.error.message, /Route not found/);
  });
});
