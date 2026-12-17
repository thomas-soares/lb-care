import { z } from 'zod';

export const inventoryItemSchema = z
  .object({
    itemType: z.enum(['medication', 'diaper']),
    medicationId: z.union([z.string().uuid(), z.literal('')]),
    name: z.string().trim().min(1, 'Informe o nome do item.').max(180),
    unit: z.string().trim().min(1, 'Informe a unidade.').max(80),
    initialQuantity: z.string().trim(),
    minAlertQuantity: z.string().trim(),
    source: z.enum(['purchased', 'sus_pickup', 'manual']),
  })
  .superRefine((values, context) => {
    if (values.itemType === 'medication' && !values.medicationId) {
      context.addIssue({
        code: 'custom',
        path: ['medicationId'],
        message: 'Selecione o medicamento relacionado.',
      });
    }
    const initialQuantity = Number(values.initialQuantity || 0);
    const minAlertQuantity = Number(values.minAlertQuantity || 0);
    if (!Number.isFinite(initialQuantity) || initialQuantity < 0) {
      context.addIssue({
        code: 'custom',
        path: ['initialQuantity'],
        message: 'Informe uma quantidade válida.',
      });
    }
    if (!Number.isFinite(minAlertQuantity) || minAlertQuantity < 0) {
      context.addIssue({
        code: 'custom',
        path: ['minAlertQuantity'],
        message: 'Informe um mínimo válido.',
      });
    }
  });

export const inventoryMovementSchema = z.object({
  movementType: z.enum(['in', 'out', 'adjustment']),
  quantity: z
    .string()
    .trim()
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      'Informe uma quantidade maior que zero.',
    ),
  source: z.enum(['purchased', 'sus_pickup', 'care_log_usage', 'manual']),
  notes: z.string().trim().max(1000),
});

export type InventoryItemFormValues = z.infer<typeof inventoryItemSchema>;
export type InventoryMovementFormValues = z.infer<
  typeof inventoryMovementSchema
>;
