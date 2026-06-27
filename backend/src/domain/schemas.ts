import { z } from 'zod';

export const lineItemInputSchema = z.object({
  productId: z.string().nullable().optional(),
  quantity: z.number().nullable().optional(),
  expectedUnitPrice: z.number().nullable().optional(),
});

export const draftPurchaseOrderInputSchema = z.object({
  supplierId: z.string().nullable().optional(),
  expectedDeliveryDate: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  items: z.array(lineItemInputSchema).optional(),
});

export const approvalDecisionInputSchema = z.object({
  userId: z.string(),
  reason: z.string().optional(),
});

export const rejectionDecisionInputSchema = approvalDecisionInputSchema.extend({
  reason: z.string().min(1, 'Reason is required for rejection'),
});
