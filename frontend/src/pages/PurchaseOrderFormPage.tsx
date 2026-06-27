import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useActiveUser } from '../App';
import { PurchaseOrderForm } from '../components/PurchaseOrderForm';
import type { Supplier, Product, PurchaseOrderDetail, DraftPurchaseOrderInput } from '../types';

export function PurchaseOrderFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { activeUser } = useActiveUser();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [initial, setInitial] = useState<PurchaseOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.getSuppliers(),
      api.getProducts(),
      id ? api.getOrder(id) : Promise.resolve(null),
    ])
      .then(([s, p, po]) => {
        setSuppliers(s);
        setProducts(p);
        setInitial(po);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (data: DraftPurchaseOrderInput) => {
    if (!activeUser) return;
    setSaving(true);
    setError(null);
    try {
      if (id) {
        await api.updateDraft(id, activeUser.id, data);
        navigate(`/purchase-orders/${id}`);
      } else {
        const po = await api.createDraft(activeUser.id, data);
        navigate(`/purchase-orders/${po.id}`);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (data: DraftPurchaseOrderInput) => {
    if (!activeUser) return;
    setSaving(true);
    setError(null);
    try {
      let poId = id;
      if (!poId) {
        const po = await api.createDraft(activeUser.id, data);
        poId = po.id;
      } else {
        await api.updateDraft(poId, activeUser.id, data);
      }
      await api.submitOrder(poId, activeUser.id);
      navigate(`/purchase-orders/${poId}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Submit failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <h1>{id ? 'Edit Purchase Order' : 'New Purchase Order'}</h1>
      </div>
      <PurchaseOrderForm
        suppliers={suppliers}
        products={products}
        initial={initial}
        onSave={handleSave}
        onSubmit={handleSubmit}
        saving={saving}
        error={error}
      />
    </div>
  );
}
