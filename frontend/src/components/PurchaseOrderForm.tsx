import { useEffect } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import type { Supplier, Product, DraftPurchaseOrderInput, PurchaseOrderDetail } from '../types';

interface Props {
  suppliers: Supplier[];
  products: Product[];
  initial?: PurchaseOrderDetail | null;
  onSave: (data: DraftPurchaseOrderInput) => Promise<void>;
  onSubmit: (data: DraftPurchaseOrderInput) => Promise<void>;
  saving: boolean;
  error: string | null;
}

interface FormValues {
  supplierId: string;
  expectedDeliveryDate: string;
  notes: string;
  items: { productId: string; quantity: string; expectedUnitPrice: string }[];
}

function toInput(values: FormValues): DraftPurchaseOrderInput {
  return {
    supplierId: values.supplierId || null,
    expectedDeliveryDate: values.expectedDeliveryDate || null,
    notes: values.notes || null,
    items: values.items.map((item) => ({
      productId: item.productId || null,
      quantity: item.quantity ? parseFloat(item.quantity) : null,
      expectedUnitPrice: item.expectedUnitPrice ? parseFloat(item.expectedUnitPrice) : null,
    })),
  };
}

function LineItemRow({
  index,
  products,
  onRemove,
  register,
  control,
}: {
  index: number;
  products: Product[];
  onRemove: () => void;
  register: ReturnType<typeof useForm<FormValues>>['register'];
  control: ReturnType<typeof useForm<FormValues>>['control'];
}) {
  const qty = useWatch({ control, name: `items.${index}.quantity` });
  const price = useWatch({ control, name: `items.${index}.expectedUnitPrice` });
  const lineTotal = (parseFloat(qty ?? '0') || 0) * (parseFloat(price ?? '0') || 0);

  return (
    <tr>
      <td>
        <select {...register(`items.${index}.productId`)}>
          <option value="">— select —</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku})
            </option>
          ))}
        </select>
      </td>
      <td>
        <input
          type="number"
          min="0"
          step="any"
          data-testid={`qty-${index}`}
          {...register(`items.${index}.quantity`)}
        />
      </td>
      <td>
        <input
          type="number"
          min="0"
          step="any"
          data-testid={`price-${index}`}
          {...register(`items.${index}.expectedUnitPrice`)}
        />
      </td>
      <td data-testid={`line-total-${index}`}>{lineTotal.toFixed(2)}</td>
      <td>
        <button type="button" className="btn btn-danger" onClick={onRemove}>
          ✕
        </button>
      </td>
    </tr>
  );
}

export function PurchaseOrderForm({
  suppliers,
  products,
  initial,
  onSave,
  onSubmit,
  saving,
  error,
}: Props) {
  const { register, control, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: {
      supplierId: initial?.supplierId ?? '',
      expectedDeliveryDate: initial?.expectedDeliveryDate ?? '',
      notes: initial?.notes ?? '',
      items:
        initial?.lineItems?.map((li) => ({
          productId: li.productId ?? '',
          quantity: li.quantity?.toString() ?? '',
          expectedUnitPrice: li.expectedUnitPrice?.toString() ?? '',
        })) ?? [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const watchedItems = useWatch({ control, name: 'items' });
  const totalValue = (watchedItems ?? []).reduce((sum, item) => {
    return sum + (parseFloat(item.quantity ?? '0') || 0) * (parseFloat(item.expectedUnitPrice ?? '0') || 0);
  }, 0);

  useEffect(() => {
    if (initial) {
      reset({
        supplierId: initial.supplierId ?? '',
        expectedDeliveryDate: initial.expectedDeliveryDate ?? '',
        notes: initial.notes ?? '',
        items:
          initial.lineItems?.map((li) => ({
            productId: li.productId ?? '',
            quantity: li.quantity?.toString() ?? '',
            expectedUnitPrice: li.expectedUnitPrice?.toString() ?? '',
          })) ?? [],
      });
    }
  }, [initial, reset]);

  const handleSave = handleSubmit((values) => onSave(toInput(values)));
  const handleSubmitForm = handleSubmit((values) => onSubmit(toInput(values)));

  return (
    <form>
      <div className="card">
        <div className="form-group">
          <label htmlFor="supplierId">Supplier</label>
          <select id="supplierId" {...register('supplierId')}>
            <option value="">— select supplier —</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="expectedDeliveryDate">Expected Delivery Date</label>
          <input
            id="expectedDeliveryDate"
            type="date"
            {...register('expectedDeliveryDate')}
          />
        </div>

        <div className="form-group">
          <label htmlFor="notes">Notes</label>
          <textarea id="notes" {...register('notes')} />
        </div>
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
              <th></th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => (
              <LineItemRow
                key={field.id}
                index={index}
                products={products}
                onRemove={() => remove(index)}
                register={register}
                control={control}
              />
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => append({ productId: '', quantity: '', expectedUnitPrice: '' })}
        >
          + Add Line Item
        </button>
        <div className="total-value" data-testid="total-value">
          Total: ${totalValue.toFixed(2)}
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="action-buttons">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save Draft'}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSubmitForm}
          disabled={saving}
        >
          {saving ? 'Submitting…' : 'Submit'}
        </button>
      </div>
    </form>
  );
}
