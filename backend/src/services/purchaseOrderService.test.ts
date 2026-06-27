import { describe, it, expect, beforeEach } from 'vitest';
import { createInMemoryDb } from '../db/database.js';
import { seedDatabase } from '../db/seed.js';
import { createPurchaseOrderService } from './purchaseOrderService.js';
import type Database from 'better-sqlite3';

let db: Database.Database;
let service: ReturnType<typeof createPurchaseOrderService>;

beforeEach(() => {
  db = createInMemoryDb();
  seedDatabase(db);
  service = createPurchaseOrderService(db);
});

// ---- helpers ----
function makeDraftWithItems(buyerId = 'user-buyer-1') {
  return service.createDraft(buyerId, {
    supplierId: 'sup-001',
    expectedDeliveryDate: '2099-12-31',
    notes: 'Test order',
    items: [{ productId: 'prod-001', quantity: 2, expectedUnitPrice: 25 }],
  });
}

function makeLargeOrder(buyerId = 'user-buyer-1') {
  // totalValue = 2 * 8500 = 17000 > 10000
  return service.createDraft(buyerId, {
    supplierId: 'sup-001',
    expectedDeliveryDate: '2099-12-31',
    items: [{ productId: 'prod-005', quantity: 2, expectedUnitPrice: 8500 }],
  });
}

// ---- createDraft ----
describe('createDraft', () => {
  it('creates a Draft purchase order', () => {
    const po = service.createDraft('user-buyer-1', {});
    expect(po.status).toBe('Draft');
    expect(po.buyerId).toBe('user-buyer-1');
    expect(po.poNumber).toMatch(/^PO-\d{8}-[0-9A-F]{4}$/);
  });

  it('computes totalValue from line items', () => {
    const po = service.createDraft('user-buyer-1', {
      items: [
        { productId: 'prod-001', quantity: 4, expectedUnitPrice: 25 },
        { productId: 'prod-002', quantity: 1, expectedUnitPrice: 150 },
      ],
    });
    expect(po.totalValue).toBe(250); // 100 + 150
  });

  it('throws if buyer does not exist', () => {
    expect(() => service.createDraft('nonexistent', {})).toThrow('not found');
  });
});

// ---- submitOrder ----
describe('submitOrder', () => {
  it('throws if supplierId is missing', () => {
    const po = service.createDraft('user-buyer-1', {
      items: [{ productId: 'prod-001', quantity: 1, expectedUnitPrice: 25 }],
    });
    expect(() => service.submitOrder(po.id, 'user-buyer-1')).toThrow('Supplier is required');
  });

  it('throws if no line items', () => {
    const po = service.createDraft('user-buyer-1', { supplierId: 'sup-001' });
    expect(() => service.submitOrder(po.id, 'user-buyer-1')).toThrow('At least one line item');
  });

  it('throws if line item has missing product', () => {
    const po = service.createDraft('user-buyer-1', {
      supplierId: 'sup-001',
      items: [{ quantity: 1, expectedUnitPrice: 25 }],
    });
    expect(() => service.submitOrder(po.id, 'user-buyer-1')).toThrow('product');
  });

  it('throws if line item has zero quantity', () => {
    const po = service.createDraft('user-buyer-1', {
      supplierId: 'sup-001',
      items: [{ productId: 'prod-001', quantity: 0, expectedUnitPrice: 25 }],
    });
    expect(() => service.submitOrder(po.id, 'user-buyer-1')).toThrow('quantity');
  });

  it('throws if line item has zero unit price', () => {
    const po = service.createDraft('user-buyer-1', {
      supplierId: 'sup-001',
      items: [{ productId: 'prod-001', quantity: 1, expectedUnitPrice: 0 }],
    });
    expect(() => service.submitOrder(po.id, 'user-buyer-1')).toThrow('unit price');
  });

  it('throws if expectedDeliveryDate is in the past', () => {
    const po = service.createDraft('user-buyer-1', {
      supplierId: 'sup-001',
      expectedDeliveryDate: '2000-01-01',
      items: [{ productId: 'prod-001', quantity: 1, expectedUnitPrice: 25 }],
    });
    expect(() => service.submitOrder(po.id, 'user-buyer-1')).toThrow('past');
  });

  it('throws if non-buyer tries to submit', () => {
    const po = makeDraftWithItems('user-buyer-1');
    expect(() => service.submitOrder(po.id, 'user-buyer-2')).toThrow('buyer');
  });

  it('auto-approves when totalValue <= 10000', () => {
    const po = makeDraftWithItems(); // totalValue = 50
    const submitted = service.submitOrder(po.id, 'user-buyer-1');
    expect(submitted.status).toBe('Approved');
    expect(submitted.approvedAt).not.toBeNull();
  });

  it('requires approval when totalValue > 10000', () => {
    const po = makeLargeOrder();
    const submitted = service.submitOrder(po.id, 'user-buyer-1');
    expect(submitted.status).toBe('Submitted');
    expect(submitted.approvedAt).toBeNull();
  });
});

// ---- approveOrder ----
describe('approveOrder', () => {
  it('blocks self-approval', () => {
    // buyer-1 creates and submits a large order, then tries to approve
    const po = makeLargeOrder('user-buyer-1');
    service.submitOrder(po.id, 'user-buyer-1');
    // user-buyer-1 is not an APPROVER anyway, but we test the specific error
    expect(() => service.approveOrder(po.id, 'user-buyer-1')).toThrow('own');
  });

  it('blocks non-APPROVER from approving', () => {
    const po = makeLargeOrder('user-buyer-1');
    service.submitOrder(po.id, 'user-buyer-1');
    expect(() => service.approveOrder(po.id, 'user-buyer-2')).toThrow('APPROVER');
  });

  it('approves a Submitted order', () => {
    const po = makeLargeOrder();
    service.submitOrder(po.id, 'user-buyer-1');
    const approved = service.approveOrder(po.id, 'user-approver-1');
    expect(approved.status).toBe('Approved');
    expect(approved.approvedAt).not.toBeNull();
  });
});

// ---- rejectOrder ----
describe('rejectOrder', () => {
  it('rejects back to Draft with reason stored', () => {
    const po = makeLargeOrder();
    service.submitOrder(po.id, 'user-buyer-1');
    const rejected = service.rejectOrder(po.id, 'user-approver-1', 'Budget exceeded');
    expect(rejected.status).toBe('Draft');
    expect(rejected.rejectionReason).toBe('Budget exceeded');
  });

  it('preserves submittedAt timestamp on rejection', () => {
    const po = makeLargeOrder();
    const submitted = service.submitOrder(po.id, 'user-buyer-1');
    const rejected = service.rejectOrder(po.id, 'user-approver-1', 'Not approved');
    expect(rejected.submittedAt).toBe(submitted.submittedAt);
  });
});

// ---- cancelOrder ----
describe('cancelOrder', () => {
  it('cancels a Draft', () => {
    const po = service.createDraft('user-buyer-1', {});
    const cancelled = service.cancelOrder(po.id);
    expect(cancelled.status).toBe('Cancelled');
  });

  it('cancels a Submitted order', () => {
    const po = makeLargeOrder();
    service.submitOrder(po.id, 'user-buyer-1');
    const cancelled = service.cancelOrder(po.id);
    expect(cancelled.status).toBe('Cancelled');
  });

  it('cancels an Approved order', () => {
    const po = makeLargeOrder();
    service.submitOrder(po.id, 'user-buyer-1');
    service.approveOrder(po.id, 'user-approver-1');
    const cancelled = service.cancelOrder(po.id);
    expect(cancelled.status).toBe('Cancelled');
  });

  it('blocks cancel of a Fulfilled order', () => {
    const po = makeDraftWithItems();
    service.submitOrder(po.id, 'user-buyer-1');
    service.fulfillOrder(po.id);
    expect(() => service.cancelOrder(po.id)).toThrow('fulfilled');
  });
});

// ---- fulfillOrder ----
describe('fulfillOrder', () => {
  it('fulfills an Approved order', () => {
    const po = makeDraftWithItems();
    service.submitOrder(po.id, 'user-buyer-1');
    const fulfilled = service.fulfillOrder(po.id);
    expect(fulfilled.status).toBe('Fulfilled');
    expect(fulfilled.fulfilledAt).not.toBeNull();
  });

  it('blocks fulfill from Draft', () => {
    const po = service.createDraft('user-buyer-1', {});
    expect(() => service.fulfillOrder(po.id)).toThrow("Cannot fulfill");
  });

  it('blocks fulfill from Submitted', () => {
    const po = makeLargeOrder();
    service.submitOrder(po.id, 'user-buyer-1');
    expect(() => service.fulfillOrder(po.id)).toThrow("Cannot fulfill");
  });
});
