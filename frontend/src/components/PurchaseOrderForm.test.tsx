import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PurchaseOrderForm } from './PurchaseOrderForm';
import type { Supplier, Product } from '../types';

const suppliers: Supplier[] = [
  { id: 'sup-001', name: 'Acme Corp', contactEmail: 'acme@acmecorp.com' },
];

const products: Product[] = [
  { id: 'prod-001', sku: 'WIDGET-A', name: 'Standard Widget', defaultPrice: 25 },
  { id: 'prod-002', sku: 'GADGET-B', name: 'Premium Gadget', defaultPrice: 150 },
];

function renderForm(
  overrides: Partial<Parameters<typeof PurchaseOrderForm>[0]> = {}
) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  render(
    <PurchaseOrderForm
      suppliers={suppliers}
      products={products}
      initial={null}
      onSave={onSave}
      onSubmit={onSubmit}
      saving={false}
      error={null}
      {...overrides}
    />
  );

  return { onSave, onSubmit };
}

describe('PurchaseOrderForm', () => {
  it('renders supplier dropdown and notes field', () => {
    renderForm();
    expect(screen.getByLabelText(/supplier/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/notes/i)).toBeInTheDocument();
  });

  it('shows $0.00 total when no items', () => {
    renderForm();
    expect(screen.getByTestId('total-value')).toHaveTextContent('$0.00');
  });

  it('adds a line item when clicking + Add Line Item', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByText(/add line item/i));
    expect(screen.getByTestId('qty-0')).toBeInTheDocument();
    expect(screen.getByTestId('price-0')).toBeInTheDocument();
  });

  it('computes line total from quantity and price', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByText(/add line item/i));

    await user.type(screen.getByTestId('qty-0'), '4');
    await user.type(screen.getByTestId('price-0'), '25');

    await waitFor(() => {
      expect(screen.getByTestId('line-total-0')).toHaveTextContent('100.00');
    });
  });

  it('computes total value across multiple items', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByText(/add line item/i));
    await user.click(screen.getByText(/add line item/i));

    await user.type(screen.getByTestId('qty-0'), '2');
    await user.type(screen.getByTestId('price-0'), '100');
    await user.type(screen.getByTestId('qty-1'), '3');
    await user.type(screen.getByTestId('price-1'), '50');

    await waitFor(() => {
      // 200 + 150 = 350
      expect(screen.getByTestId('total-value')).toHaveTextContent('$350.00');
    });
  });

  it('calls onSave when Save Draft is clicked', async () => {
    const user = userEvent.setup();
    const { onSave } = renderForm();
    await user.click(screen.getByText(/save draft/i));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledOnce();
    });
  });

  it('calls onSubmit when Submit is clicked', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();
    await user.click(screen.getByText(/^submit$/i));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce();
    });
  });

  it('shows error message when error prop is set', () => {
    renderForm({ error: 'Something went wrong' });
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('disables buttons when saving', () => {
    renderForm({ saving: true });
    expect(screen.getByText(/saving/i)).toBeDisabled();
  });
});
