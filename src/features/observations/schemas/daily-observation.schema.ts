import { z } from 'zod';

export const dailyObservationSchema = z.object({
  date: z.string().min(1, 'Informe a data.'),
  shift: z.enum(['', 'M', 'T', 'N', 'Md']),
  mood: z.string().trim().max(80),
  lucidity: z.string().trim().max(80),
  notes: z.string().trim().max(4000, 'Use no máximo 4.000 caracteres.'),
});

export type DailyObservationFormValues = z.infer<typeof dailyObservationSchema>;
