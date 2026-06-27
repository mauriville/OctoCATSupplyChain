import type {
  PurchaseOrder,
  PurchaseOrderDetail,
  Supplier,
  Product,
  User,
  SupplierNotification,
  DraftPurchaseOrderInput,
} from './types';

const BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? 'Request failed');
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Purchase Orders
  listOrders(status?: string, q?: string): Promise<PurchaseOrder[]> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request(`/purchase-orders${qs ? `?${qs}` : ''}`);
  },

  getOrder(id: string): Promise<PurchaseOrderDetail> {
    return request(`/purchase-orders/${id}`);
  },

  createDraft(userId: string, input: DraftPurchaseOrderInput): Promise<PurchaseOrder> {
    return request('/purchase-orders', {
      method: 'POST',
      headers: { 'x-user-id': userId },
      body: JSON.stringify(input),
    });
  },

  updateDraft(id: string, userId: string, input: DraftPurchaseOrderInput): Promise<PurchaseOrder> {
    return request(`/purchase-orders/${id}`, {
      method: 'PUT',
      headers: { 'x-user-id': userId },
      body: JSON.stringify(input),
    });
  },

  submitOrder(id: string, userId: string): Promise<PurchaseOrder> {
    return request(`/purchase-orders/${id}/submit`, {
      method: 'POST',
      headers: { 'x-user-id': userId },
    });
  },

  approveOrder(id: string, userId: string, reason?: string): Promise<PurchaseOrder> {
    return request(`/purchase-orders/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ userId, reason }),
    });
  },

  rejectOrder(id: string, userId: string, reason: string): Promise<PurchaseOrder> {
    return request(`/purchase-orders/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ userId, reason }),
    });
  },

  cancelOrder(id: string): Promise<PurchaseOrder> {
    return request(`/purchase-orders/${id}/cancel`, { method: 'POST' });
  },

  fulfillOrder(id: string): Promise<PurchaseOrder> {
    return request(`/purchase-orders/${id}/fulfill`, { method: 'POST' });
  },

  // Catalog
  getSuppliers(): Promise<Supplier[]> {
    return request('/suppliers');
  },

  getProducts(): Promise<Product[]> {
    return request('/products');
  },

  getUsers(): Promise<User[]> {
    return request('/users');
  },

  getNotifications(): Promise<SupplierNotification[]> {
    return request('/notifications');
  },
};
