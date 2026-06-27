export type PurchaseOrderStatus = 'Draft' | 'Submitted' | 'Approved' | 'Fulfilled' | 'Cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'BUYER' | 'APPROVER';
}

export interface Supplier {
  id: string;
  name: string;
  contactEmail: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  defaultPrice: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  buyerId: string;
  supplierId: string | null;
  status: PurchaseOrderStatus;
  currency: string;
  notes: string | null;
  totalValue: number;
  rejectionReason: string | null;
  expectedDeliveryDate: string | null;
  createdAt: string;
  submittedAt: string | null;
  approvedAt: string | null;
  fulfilledAt: string | null;
  cancelledAt: string | null;
}

export interface PurchaseOrderLineItem {
  id: string;
  purchaseOrderId: string;
  productId: string | null;
  quantity: number | null;
  expectedUnitPrice: number | null;
  lineTotal: number;
}

export interface ApprovalDecision {
  id: string;
  purchaseOrderId: string;
  approverId: string;
  decision: 'APPROVED' | 'REJECTED';
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface SupplierNotification {
  id: string;
  purchaseOrderId: string;
  supplierId: string;
  message: string;
  createdAt: string;
}

export interface PurchaseOrderDetail extends PurchaseOrder {
  buyer: User | null;
  supplier: Supplier | null;
  lineItems: PurchaseOrderLineItem[];
  approvalDecisions: ApprovalDecision[];
}

// Input types
export interface LineItemInput {
  productId?: string | null;
  quantity?: number | null;
  expectedUnitPrice?: number | null;
}

export interface DraftPurchaseOrderInput {
  supplierId?: string | null;
  expectedDeliveryDate?: string | null;
  notes?: string | null;
  items?: LineItemInput[];
}
