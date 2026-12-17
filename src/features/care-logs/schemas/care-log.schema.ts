import { z } from 'zod';

export const careCategorySchema = z.enum([
  'medication',
  'enteral_diet',
  'water',
  'diaper',
  'dressing',
]);

export const shiftSchema = z.enum(['M', 'T', 'N', 'Md']);

export const careLogSchema = z
  .object({
    category: careCategorySchema,
    shift: shiftSchema,
    performedAt: z.string().min(1, 'Informe a data e o horário.'),
    performedByName: z
      .string()
      .trim()
      .min(1, 'Informe quem realizou o cuidado.')
      .max(120),
    notes: z.string().trim().max(2000, 'Use no máximo 2.000 caracteres.'),
    medicationId: z.union([z.string().uuid(), z.literal('')]),
    volumeMl: z.string().trim(),
    infusionType: z.enum(['', 'bolus', 'gravity', 'pump']),
    flushWaterMl: z.string().trim(),
    diaperType: z.enum(['', 'urine', 'bowel', 'both', 'clean']),
    aspect: z.string().trim(),
    location: z.string().trim(),
    dressingType: z.string().trim(),
    woundAspect: z.string().trim(),
    consumeInventory: z.boolean(),
    inventoryItemId: z.union([z.string().uuid(), z.literal('')]),
    inventoryQuantity: z.string().trim(),
  })
  .superRefine((values, context) => {
    if (values.category === 'water' || values.category === 'enteral_diet') {
      const volume = Number(values.volumeMl);
      if (!values.volumeMl || !Number.isFinite(volume) || volume <= 0) {
        context.addIssue({
          code: 'custom',
          path: ['volumeMl'],
          message: 'Informe um volume maior que zero.',
        });
      }
    }

    if (values.flushWaterMl) {
      const flushWater = Number(values.flushWaterMl);
      if (!Number.isFinite(flushWater) || flushWater < 0) {
        context.addIssue({
          code: 'custom',
          path: ['flushWaterMl'],
          message: 'Informe um volume válido.',
        });
      }
    }

    if (values.category === 'diaper' && !values.diaperType) {
      context.addIssue({
        code: 'custom',
        path: ['diaperType'],
        message: 'Selecione o tipo de troca.',
      });
    }

    if (values.category === 'dressing' && !values.location) {
      context.addIssue({
        code: 'custom',
        path: ['location'],
        message: 'Informe o local do curativo.',
      });
    }

    if (values.consumeInventory) {
      const quantity = Number(values.inventoryQuantity);
      if (!values.inventoryItemId) {
        context.addIssue({
          code: 'custom',
          path: ['inventoryItemId'],
          message: 'Selecione o item de estoque usado.',
        });
      }
      if (
        !values.inventoryQuantity ||
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {
        context.addIssue({
          code: 'custom',
          path: ['inventoryQuantity'],
          message: 'Informe uma quantidade maior que zero.',
        });
      }
    }
  });

export type CareLogFormValues = z.infer<typeof careLogSchema>;
