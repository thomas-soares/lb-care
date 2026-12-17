import { z } from 'zod';

export const medicationSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do medicamento.').max(180),
  dosage: z.string().trim().min(1, 'Informe a dose prescrita.').max(120),
  unit: z.string().trim().min(1, 'Informe a unidade de estoque.').max(80),
  prescribingDoctor: z.string().trim().max(160),
  instructions: z.string().trim().max(2000),
  shift: z.enum(['M', 'T', 'N', 'Md']),
  targetTime: z.string().min(1, 'Informe o horário.'),
});

export type MedicationFormValues = z.infer<typeof medicationSchema>;
