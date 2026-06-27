import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createInMemoryDb } from '../db/database.js';
import { seedDatabase } from '../db/seed.js';
import { createApp } from '../app.js';
import type Database from 'better-sqlite3';

let db: Database.Database;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = createInMemoryDb();
  seedDatabase(db);
  app = createApp(db);
});

afterEach(() => {
  db.close();
});

// ---- helpers ----
async function createDraft(overrides: Record<string, unknown> = {}) {
  const body = {
    supplierId: 'sup-001',
    expectedDeliveryDate: '2099-12-31',
    notes: 'Test',
    items: [{ productId: 'prod-001', quantity: 2, expectedUnitPrice: 25 }],
    ...overrides,
  };
  return request(app)
    .post('/api/purchase-orders')
    .set('x-user-id', 'user-buyer-1')
    .send(body);
}

async function submitPO(id: string) {
  return request(app)
    .post(`/api/purchase-orders/${id}/submit`)
    .set('x-user-id', 'user-buyer-1');
}

// ---- tests ----
describe('POST /api/purchase-orders', () => {
  it('creates a draft and returns 201', async () => {
    const res = await createDraft();
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('Draft');
    expect(res.body.poNumber).toMatch(/^PO-/);
  });

  it('returns 400 without x-user-id header', async () => {
    const res = await request(app).post('/api/purchase-orders').send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/purchase-orders', () => {
  it('returns array of purchase orders', async () => {
    await createDraft();
    const res = await request(app).get('/api/purchase-orders');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('filters by status', async () => {
    await createDraft();
    const res = await request(app).get('/api/purchase-orders?status=Draft');
    expect(res.status).toBe(200);
    expect(res.body.every((po: { status: string }) => po.status === 'Draft')).toBe(true);
  });
});

describe('GET /api/purchase-orders/:id', () => {
  it('returns PO detail', async () => {
    const created = await createDraft();
    const res = await request(app).get(`/api/purchase-orders/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.lineItems).toBeDefined();
  });

  it('returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/purchase-orders/nonexistent');
    expect(res.status).toBe(404);
  });
});

describe('POST /api/purchase-orders/:id/submit', () => {
  it('auto-approves small order', async () => {
    const created = await createDraft();
    const res = await submitPO(created.body.id);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Approved');
  });

  it('returns 400 when supplier missing', async () => {
    const created = await createDraft({ supplierId: null });
    const res = await submitPO(created.body.id);
    expect(res.status).toBe(400);
  });
});

describe('POST /api/purchase-orders/:id/approve', () => {
  it('approves a submitted order', async () => {
    // Create large order (> 10000)
    const created = await request(app)
      .post('/api/purchase-orders')
      .set('x-user-id', 'user-buyer-1')
      .send({
        supplierId: 'sup-001',
        expectedDeliveryDate: '2099-12-31',
        items: [{ productId: 'prod-005', quantity: 2, expectedUnitPrice: 8500 }],
      });
    await submitPO(created.body.id);
    const res = await request(app)
      .post(`/api/purchase-orders/${created.body.id}/approve`)
      .send({ userId: 'user-approver-1' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Approved');
  });

  it('returns 403 for self-approval', async () => {
    const created = await request(app)
      .post('/api/purchase-orders')
      .set('x-user-id', 'user-buyer-1')
      .send({
        supplierId: 'sup-001',
        expectedDeliveryDate: '2099-12-31',
        items: [{ productId: 'prod-005', quantity: 2, expectedUnitPrice: 8500 }],
      });
    await submitPO(created.body.id);
    const res = await request(app)
      .post(`/api/purchase-orders/${created.body.id}/approve`)
      .send({ userId: 'user-buyer-1' });
    expect(res.status).toBe(403);
  });
});

describe('POST /api/purchase-orders/:id/reject', () => {
  it('rejects to draft', async () => {
    const created = await request(app)
      .post('/api/purchase-orders')
      .set('x-user-id', 'user-buyer-1')
      .send({
        supplierId: 'sup-001',
        expectedDeliveryDate: '2099-12-31',
        items: [{ productId: 'prod-005', quantity: 2, expectedUnitPrice: 8500 }],
      });
    await submitPO(created.body.id);
    const res = await request(app)
      .post(`/api/purchase-orders/${created.body.id}/reject`)
      .send({ userId: 'user-approver-1', reason: 'Over budget' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Draft');
    expect(res.body.rejectionReason).toBe('Over budget');
  });
});

describe('POST /api/purchase-orders/:id/cancel', () => {
  it('cancels a draft', async () => {
    const created = await createDraft();
    const res = await request(app).post(`/api/purchase-orders/${created.body.id}/cancel`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Cancelled');
  });
});

describe('POST /api/purchase-orders/:id/fulfill', () => {
  it('fulfills an approved order', async () => {
    const created = await createDraft();
    await submitPO(created.body.id);
    const res = await request(app).post(`/api/purchase-orders/${created.body.id}/fulfill`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Fulfilled');
  });
});

describe('GET /api/suppliers', () => {
  it('returns suppliers', async () => {
    const res = await request(app).get('/api/suppliers');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /api/products', () => {
  it('returns products', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /api/users', () => {
  it('returns users', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(4);
  });
});
