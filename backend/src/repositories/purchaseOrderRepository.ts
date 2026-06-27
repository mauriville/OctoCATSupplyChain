import type Database from 'better-sqlite3';
import type {
  PurchaseOrder,
  PurchaseOrderLineItem,
  ApprovalDecision,
  PurchaseOrderDetail,
  User,
  Supplier,
} from '../domain/types.js';

export function createPurchaseOrderRepository(db: Database.Database) {
  return {
    findById(id: string): PurchaseOrder | undefined {
      return db
        .prepare('SELECT * FROM purchase_orders WHERE id = ?')
        .get(id) as PurchaseOrder | undefined;
    },

    findAll(status?: string, q?: string): PurchaseOrder[] {
      let query = 'SELECT po.* FROM purchase_orders po';
      const params: unknown[] = [];

      if (q) {
        query +=
          ' LEFT JOIN suppliers s ON po.supplierId = s.id';
      }

      const conditions: string[] = [];
      if (status) {
        conditions.push('po.status = ?');
        params.push(status);
      }
      if (q) {
        conditions.push('(po.poNumber LIKE ? OR s.name LIKE ?)');
        params.push(`%${q}%`, `%${q}%`);
      }

      if (conditions.length) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY po.createdAt DESC';

      return db.prepare(query).all(...params) as PurchaseOrder[];
    },

    findDetailById(id: string): PurchaseOrderDetail | undefined {
      const po = this.findById(id);
      if (!po) return undefined;

      const buyer = db
        .prepare('SELECT * FROM users WHERE id = ?')
        .get(po.buyerId) as User | null;

      const supplier = po.supplierId
        ? (db.prepare('SELECT * FROM suppliers WHERE id = ?').get(po.supplierId) as Supplier | null)
        : null;

      const lineItems = db
        .prepare('SELECT * FROM purchase_order_line_items WHERE purchaseOrderId = ?')
        .all(id) as PurchaseOrderLineItem[];

      const approvalDecisions = db
        .prepare('SELECT * FROM approval_decisions WHERE purchaseOrderId = ? ORDER BY createdAt DESC')
        .all(id) as ApprovalDecision[];

      return { ...po, buyer, supplier, lineItems, approvalDecisions };
    },

    create(po: PurchaseOrder): void {
      db.prepare(`
        INSERT INTO purchase_orders
          (id, poNumber, buyerId, supplierId, status, currency, notes, totalValue,
           rejectionReason, expectedDeliveryDate, createdAt, submittedAt, approvedAt, fulfilledAt, cancelledAt)
        VALUES
          (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        po.id, po.poNumber, po.buyerId, po.supplierId, po.status, po.currency,
        po.notes, po.totalValue, po.rejectionReason, po.expectedDeliveryDate,
        po.createdAt, po.submittedAt, po.approvedAt, po.fulfilledAt, po.cancelledAt
      );
    },

    update(po: PurchaseOrder): void {
      db.prepare(`
        UPDATE purchase_orders SET
          poNumber = ?, buyerId = ?, supplierId = ?, status = ?, currency = ?,
          notes = ?, totalValue = ?, rejectionReason = ?, expectedDeliveryDate = ?,
          createdAt = ?, submittedAt = ?, approvedAt = ?, fulfilledAt = ?, cancelledAt = ?
        WHERE id = ?
      `).run(
        po.poNumber, po.buyerId, po.supplierId, po.status, po.currency,
        po.notes, po.totalValue, po.rejectionReason, po.expectedDeliveryDate,
        po.createdAt, po.submittedAt, po.approvedAt, po.fulfilledAt, po.cancelledAt,
        po.id
      );
    },

    replaceLineItems(purchaseOrderId: string, items: PurchaseOrderLineItem[]): void {
      db.prepare('DELETE FROM purchase_order_line_items WHERE purchaseOrderId = ?').run(purchaseOrderId);
      const insert = db.prepare(`
        INSERT INTO purchase_order_line_items (id, purchaseOrderId, productId, quantity, expectedUnitPrice, lineTotal)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const item of items) {
        insert.run(item.id, item.purchaseOrderId, item.productId, item.quantity, item.expectedUnitPrice, item.lineTotal);
      }
    },

    createApprovalDecision(decision: ApprovalDecision): void {
      db.prepare(`
        INSERT INTO approval_decisions (id, purchaseOrderId, approverId, decision, reason, createdAt, decidedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        decision.id, decision.purchaseOrderId, decision.approverId,
        decision.decision, decision.reason, decision.createdAt, decision.decidedAt
      );
    },
  };
}

export type PurchaseOrderRepository = ReturnType<typeof createPurchaseOrderRepository>;
