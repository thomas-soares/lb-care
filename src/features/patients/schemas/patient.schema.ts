import { z } from 'zod';

export const patientSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome do paciente.').max(160),
    birthDate: z.string().optional(),
    isMelhorEmCasa: z.boolean(),
    melhorEmCasaStartDate: z.string().optional(),
    melhorEmCasaNotes: z.string().trim().max(2000).optional(),
    dailyWaterGoalMl: z.string().trim().optional(),
    notes: z.string().trim().max(4000).optional(),
  })
  .superRefine((values, context) => {
    if (values.dailyWaterGoalMl) {
      const goal = Number(values.dailyWaterGoalMl);
      if (!Number.isInteger(goal) || goal <= 0) {
        context.addIssue({
          code: 'custom',
          path: ['dailyWaterGoalMl'],
          message: 'Informe uma meta em mililitros maior que zero.',
        });
      }
    }
  });

export type PatientFormValues = z.infer<typeof patientSchema>;
