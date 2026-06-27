import type Database from 'better-sqlite3';
import type {
  PurchaseOrder,
  PurchaseOrderDetail,
  PurchaseOrderLineItem,
  DraftPurchaseOrderInput,
} from '../domain/types.js';
import { ValidationError, NotFoundError, ForbiddenError } from '../domain/errors.js';
import { generateId, generatePoNumber, nowIso, isDateInPast } from '../domain/utils.js';
import { createPurchaseOrderRepository } from '../repositories/purchaseOrderRepository.js';
import { createCatalogRepository } from '../repositories/catalogRepository.js';

const AUTO_APPROVE_THRESHOLD = 10000;

export function createPurchaseOrderService(db: Database.Database) {
  const poRepo = createPurchaseOrderRepository(db);
  const catalogRepo = createCatalogRepository(db);

  function computeLineItems(
    purchaseOrderId: string,
    items: DraftPurchaseOrderInput['items']
  ): { lineItems: PurchaseOrderLineItem[]; totalValue: number } {
    const lineItems: PurchaseOrderLineItem[] = (items ?? []).map((item) => {
      const qty = item.quantity ?? 0;
      const price = item.expectedUnitPrice ?? 0;
      const lineTotal = qty * price;
      return {
        id: generateId(),
        purchaseOrderId,
        productId: item.productId ?? null,
        quantity: item.quantity ?? null,
        expectedUnitPrice: item.expectedUnitPrice ?? null,
        lineTotal,
      };
    });
    const totalValue = lineItems.reduce((sum, li) => sum + li.lineTotal, 0);
    return { lineItems, totalValue };
  }

  function requirePO(id: string): PurchaseOrder {
    const po = poRepo.findById(id);
    if (!po) throw new NotFoundError(`Purchase order ${id} not found`);
    return po;
  }

  return {
    listOrders(status?: string, q?: string): PurchaseOrder[] {
      return poRepo.findAll(status, q);
    },

    getOrder(id: string): PurchaseOrderDetail {
      const detail = poRepo.findDetailById(id);
      if (!detail) throw new NotFoundError(`Purchase order ${id} not found`);
      return detail;
    },

    createDraft(buyerId: string, input: DraftPurchaseOrderInput): PurchaseOrder {
      const buyer = catalogRepo.getUserById(buyerId);
      if (!buyer) throw new ValidationError(`User ${buyerId} not found`);

      const id = generateId();
      const { lineItems, totalValue } = computeLineItems(id, input.items);

      const po: PurchaseOrder = {
        id,
        poNumber: generatePoNumber(),
        buyerId,
        supplierId: input.supplierId ?? null,
        status: 'Draft',
        currency: 'USD',
        notes: input.notes ?? null,
        totalValue,
        rejectionReason: null,
        expectedDeliveryDate: input.expectedDeliveryDate ?? null,
        createdAt: nowIso(),
        submittedAt: null,
        approvedAt: null,
        fulfilledAt: null,
        cancelledAt: null,
      };

      db.transaction(() => {
        poRepo.create(po);
        poRepo.replaceLineItems(id, lineItems);
      })();

      return po;
    },

    updateDraft(id: string, buyerId: string, input: DraftPurchaseOrderInput): PurchaseOrder {
      const po = requirePO(id);
      if (po.status !== 'Draft') {
        throw new ForbiddenError('Only Draft purchase orders can be updated');
      }
      if (po.buyerId !== buyerId) {
        throw new ForbiddenError('Only the buyer can update this purchase order');
      }

      const { lineItems, totalValue } = computeLineItems(id, input.items);

      const updated: PurchaseOrder = {
        ...po,
        supplierId: input.supplierId !== undefined ? (input.supplierId ?? null) : po.supplierId,
        notes: input.notes !== undefined ? (input.notes ?? null) : po.notes,
        expectedDeliveryDate:
          input.expectedDeliveryDate !== undefined
            ? (input.expectedDeliveryDate ?? null)
            : po.expectedDeliveryDate,
        totalValue,
      };

      db.transaction(() => {
        poRepo.update(updated);
        poRepo.replaceLineItems(id, lineItems);
      })();

      return updated;
    },

    submitOrder(id: string, userId: string): PurchaseOrder {
      const po = requirePO(id);

      if (po.status !== 'Draft') {
        throw new ValidationError(`Cannot submit a purchase order with status '${po.status}'`);
      }
      if (po.buyerId !== userId) {
        throw new ForbiddenError('Only the buyer can submit this purchase order');
      }

      // Validation
      if (!po.supplierId) {
        throw new ValidationError('Supplier is required before submission');
      }

      const lineItems = db
        .prepare('SELECT * FROM purchase_order_line_items WHERE purchaseOrderId = ?')
        .all(id) as PurchaseOrderLineItem[];

      if (lineItems.length === 0) {
        throw new ValidationError('At least one line item is required before submission');
      }

      for (const item of lineItems) {
        if (!item.productId) throw new ValidationError('Each line item must have a product');
        if (!item.quantity || item.quantity <= 0)
          throw new ValidationError('Each line item must have a quantity greater than 0');
        if (!item.expectedUnitPrice || item.expectedUnitPrice <= 0)
          throw new ValidationError('Each line item must have a unit price greater than 0');
      }

      if (po.expectedDeliveryDate && isDateInPast(po.expectedDeliveryDate)) {
        throw new ValidationError('Expected delivery date cannot be in the past');
      }

      const now = nowIso();
      const isAutoApprove = po.totalValue <= AUTO_APPROVE_THRESHOLD;

      const updated: PurchaseOrder = {
        ...po,
        status: isAutoApprove ? 'Approved' : 'Submitted',
        submittedAt: now,
        approvedAt: isAutoApprove ? now : null,
        rejectionReason: null,
      };

      db.transaction(() => {
        poRepo.update(updated);
        if (isAutoApprove && po.supplierId) {
          catalogRepo.createNotification(
            generateId(),
            po.id,
            po.supplierId,
            `Purchase order ${po.poNumber} has been approved for ${po.totalValue} ${po.currency}.`,
            now
          );
        }
      })();

      return updated;
    },

    approveOrder(id: string, approverId: string, reason?: string): PurchaseOrder {
      const po = requirePO(id);

      if (po.status !== 'Submitted') {
        throw new ValidationError(`Cannot approve a purchase order with status '${po.status}'`);
      }
      if (po.buyerId === approverId) {
        throw new ForbiddenError('Buyers cannot approve their own purchase orders');
      }

      const approver = catalogRepo.getUserById(approverId);
      if (!approver) throw new ValidationError(`User ${approverId} not found`);
      if (approver.role !== 'APPROVER') {
        throw new ForbiddenError('Only users with APPROVER role can approve purchase orders');
      }

      const now = nowIso();
      const updated: PurchaseOrder = { ...po, status: 'Approved', approvedAt: now };

      db.transaction(() => {
        poRepo.update(updated);
        poRepo.createApprovalDecision({
          id: generateId(),
          purchaseOrderId: id,
          approverId,
          decision: 'APPROVED',
          reason: reason ?? null,
          createdAt: now,
          decidedAt: now,
        });
        if (po.supplierId) {
          catalogRepo.createNotification(
            generateId(),
            po.id,
            po.supplierId,
            `Purchase order ${po.poNumber} has been approved for ${po.totalValue} ${po.currency}.`,
            now
          );
        }
      })();

      return updated;
    },

    rejectOrder(id: string, approverId: string, reason: string): PurchaseOrder {
      const po = requirePO(id);

      if (po.status !== 'Submitted') {
        throw new ValidationError(`Cannot reject a purchase order with status '${po.status}'`);
      }
      if (po.buyerId === approverId) {
        throw new ForbiddenError('Buyers cannot reject their own purchase orders');
      }

      const approver = catalogRepo.getUserById(approverId);
      if (!approver) throw new ValidationError(`User ${approverId} not found`);
      if (approver.role !== 'APPROVER') {
        throw new ForbiddenError('Only users with APPROVER role can reject purchase orders');
      }

      const now = nowIso();
      const updated: PurchaseOrder = {
        ...po,
        status: 'Draft',
        rejectionReason: reason,
        submittedAt: po.submittedAt,
      };

      db.transaction(() => {
        poRepo.update(updated);
        poRepo.createApprovalDecision({
          id: generateId(),
          purchaseOrderId: id,
          approverId,
          decision: 'REJECTED',
          reason,
          createdAt: now,
          decidedAt: now,
        });
      })();

      return updated;
    },

    cancelOrder(id: string): PurchaseOrder {
      const po = requirePO(id);

      if (po.status === 'Fulfilled') {
        throw new ValidationError('Cannot cancel a fulfilled purchase order');
      }
      if (po.status === 'Cancelled') {
        throw new ValidationError('Purchase order is already cancelled');
      }

      const updated: PurchaseOrder = {
        ...po,
        status: 'Cancelled',
        cancelledAt: nowIso(),
      };

      poRepo.update(updated);
      return updated;
    },

    fulfillOrder(id: string): PurchaseOrder {
      const po = requirePO(id);

      if (po.status !== 'Approved') {
        throw new ValidationError(`Cannot fulfill a purchase order with status '${po.status}'`);
      }

      const updated: PurchaseOrder = {
        ...po,
        status: 'Fulfilled',
        fulfilledAt: nowIso(),
      };

      poRepo.update(updated);
      return updated;
    },
  };
}

export type PurchaseOrderService = ReturnType<typeof createPurchaseOrderService>;
