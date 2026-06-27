import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { PurchaseOrder, PurchaseOrderStatus } from '../types';

const STATUSES: PurchaseOrderStatus[] = ['Draft', 'Submitted', 'Approved', 'Fulfilled', 'Cancelled'];

export function PurchaseOrderListPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .listOrders(status || undefined, q || undefined)
      .then(setOrders)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [status, q]);

  return (
    <div>
      <div className="page-header">
        <h1>Purchase Orders</h1>
        <Link to="/new" className="btn btn-primary">
          + New PO
        </Link>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search by PO number or supplier…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {loading ? (
        <div className="loading">Loading…</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>PO Number</th>
              <th>Status</th>
              <th>Total Value</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#57606a' }}>
                  No purchase orders found.
                </td>
              </tr>
            ) : (
              orders.map((po) => (
                <tr key={po.id}>
                  <td>{po.poNumber}</td>
                  <td>
                    <span className={`status-badge status-${po.status}`}>{po.status}</span>
                  </td>
                  <td>${po.totalValue.toFixed(2)}</td>
                  <td>{new Date(po.createdAt).toLocaleDateString()}</td>
                  <td>
                    <Link to={`/purchase-orders/${po.id}`} className="btn btn-secondary">
                      View
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
