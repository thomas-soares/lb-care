import { z } from 'zod';

export const clinicalEventSchema = z.object({
  eventType: z.enum(['home_visit', 'consultation', 'exam']),
  title: z
    .string()
    .trim()
    .min(1, 'Informe o motivo, especialidade ou exame.')
    .max(180),
  occurredAt: z.string().min(1, 'Informe a data e o horário.'),
  professionalName: z
    .string()
    .trim()
    .min(1, 'Informe o profissional ou serviço.')
    .max(160),
  specialty: z.string().trim().max(120),
  location: z.string().trim().max(180),
  status: z.enum(['scheduled', 'completed', 'canceled']),
  summaryNotes: z.string().trim().max(4000, 'Use no máximo 4.000 caracteres.'),
});

export type ClinicalEventFormValues = z.infer<typeof clinicalEventSchema>;
