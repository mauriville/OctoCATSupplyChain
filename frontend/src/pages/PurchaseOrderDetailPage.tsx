import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import { useActiveUser } from '../App';
import type { PurchaseOrderDetail } from '../types';

export function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeUser } = useActiveUser();

  const [po, setPo] = useState<PurchaseOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    api
      .getOrder(id)
      .then(setPo)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (fn: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await fn();
      load();
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : 'Action failed');
    }
  };

  if (loading) return <div className="loading">Loading…</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!po) return null;

  const isApprover = activeUser?.role === 'APPROVER';
  const isBuyer = activeUser?.role === 'BUYER';
  const isSelf = activeUser?.id === po.buyerId;

  const canEdit = po.status === 'Draft' && isSelf;
  const canSubmit = po.status === 'Draft' && isSelf;
  const canApprove = po.status === 'Submitted' && isApprover && !isSelf;
  const canReject = po.status === 'Submitted' && isApprover && !isSelf;
  const canCancel = ['Draft', 'Submitted', 'Approved'].includes(po.status);
  const canFulfill = po.status === 'Approved' && isBuyer;

  return (
    <div>
      <div className="page-header">
        <h1>{po.poNumber}</h1>
        <span className={`status-badge status-${po.status}`}>{po.status}</span>
      </div>

      {po.rejectionReason && (
        <div className="rejection-reason">
          <strong>Rejected:</strong> {po.rejectionReason}
        </div>
      )}

      <div className="card">
        <div className="detail-grid">
          <div className="detail-field">
            <label>Buyer</label>
            <p>{po.buyer?.name ?? po.buyerId}</p>
          </div>
          <div className="detail-field">
            <label>Supplier</label>
            <p>{po.supplier?.name ?? '—'}</p>
          </div>
          <div className="detail-field">
            <label>Currency</label>
            <p>{po.currency}</p>
          </div>
          <div className="detail-field">
            <label>Total Value</label>
            <p>${po.totalValue.toFixed(2)}</p>
          </div>
          <div className="detail-field">
            <label>Expected Delivery</label>
            <p>{po.expectedDeliveryDate ?? '—'}</p>
          </div>
          <div className="detail-field">
            <label>Created</label>
            <p>{new Date(po.createdAt).toLocaleString()}</p>
          </div>
          {po.submittedAt && (
            <div className="detail-field">
              <label>Submitted</label>
              <p>{new Date(po.submittedAt).toLocaleString()}</p>
            </div>
          )}
          {po.approvedAt && (
            <div className="detail-field">
              <label>Approved</label>
              <p>{new Date(po.approvedAt).toLocaleString()}</p>
            </div>
          )}
          {po.fulfilledAt && (
            <div className="detail-field">
              <label>Fulfilled</label>
              <p>{new Date(po.fulfilledAt).toLocaleString()}</p>
            </div>
          )}
          {po.cancelledAt && (
            <div className="detail-field">
              <label>Cancelled</label>
              <p>{new Date(po.cancelledAt).toLocaleString()}</p>
            </div>
          )}
        </div>
        {po.notes && (
          <div className="detail-field">
            <label>Notes</label>
            <p>{po.notes}</p>
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Line Items</h3>
        <table className="line-items-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {po.lineItems.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: '#57606a' }}>
                  No line items.
                </td>
              </tr>
            ) : (
              po.lineItems.map((li) => (
                <tr key={li.id}>
                  <td>{li.productId ?? '—'}</td>
                  <td>{li.quantity ?? '—'}</td>
                  <td>{li.expectedUnitPrice != null ? `$${li.expectedUnitPrice.toFixed(2)}` : '—'}</td>
                  <td>${li.lineTotal.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {po.approvalDecisions.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '0.75rem' }}>Approval History</h3>
          <table>
            <thead>
              <tr>
                <th>Decision</th>
                <th>Approver</th>
                <th>Reason</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {po.approvalDecisions.map((d) => (
                <tr key={d.id}>
                  <td>
                    <span
                      className={`status-badge ${d.decision === 'APPROVED' ? 'status-Approved' : 'status-Cancelled'}`}
                    >
                      {d.decision}
                    </span>
                  </td>
                  <td>{d.approverId}</td>
                  <td>{d.reason ?? '—'}</td>
                  <td>{d.decidedAt ? new Date(d.decidedAt).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {actionError && <div className="error-msg">{actionError}</div>}

      <div className="action-buttons">
        {canEdit && (
          <Link to={`/purchase-orders/${po.id}/edit`} className="btn btn-secondary">
            Edit
          </Link>
        )}
        {canSubmit && activeUser && (
          <button
            className="btn btn-primary"
            onClick={() => runAction(() => api.submitOrder(po.id, activeUser.id))}
          >
            Submit
          </button>
        )}
        {canApprove && activeUser && (
          <button
            className="btn btn-info"
            onClick={() => runAction(() => api.approveOrder(po.id, activeUser.id))}
          >
            Approve
          </button>
        )}
        {canReject && activeUser && (
          <button
            className="btn btn-warning"
            onClick={() => {
              const reason = window.prompt('Reason for rejection:');
              if (reason !== null) {
                runAction(() => api.rejectOrder(po.id, activeUser.id, reason));
              }
            }}
          >
            Reject
          </button>
        )}
        {canCancel && (
          <button
            className="btn btn-danger"
            onClick={() => {
              if (window.confirm('Cancel this purchase order?')) {
                runAction(() => api.cancelOrder(po.id));
              }
            }}
          >
            Cancel
          </button>
        )}
        {canFulfill && (
          <button
            className="btn btn-primary"
            onClick={() => runAction(() => api.fulfillOrder(po.id))}
          >
            Fulfill
          </button>
        )}
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          ← Back to List
        </button>
      </div>
    </div>
  );
}
