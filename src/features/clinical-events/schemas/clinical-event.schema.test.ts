import { describe, expect, it } from 'vitest';
import { clinicalEventSchema } from './clinical-event.schema';

const validEvent = {
  eventType: 'home_visit',
  title: 'Visita domiciliar',
  occurredAt: '2026-12-17T10:00',
  professionalName: 'Equipe de enfermagem',
  specialty: 'Enfermagem',
  location: 'Domicílio',
  status: 'completed',
  summaryNotes: 'Conduta registrada pela equipe.',
};

describe('clinicalEventSchema', () => {
  it('accepts a complete home visit', () => {
    expect(clinicalEventSchema.safeParse(validEvent).success).toBe(true);
  });

  it('requires a title, date, and professional or service', () => {
    expect(
      clinicalEventSchema.safeParse({
        ...validEvent,
        title: '',
        occurredAt: '',
        professionalName: '',
      }).success,
    ).toBe(false);
  });

  it('trims optional text and accepts each supported event status', () => {
    for (const status of ['scheduled', 'completed', 'canceled'] as const) {
      const result = clinicalEventSchema.safeParse({
        ...validEvent,
        status,
        specialty: '  Enfermagem  ',
      });

      expect(result.success).toBe(true);
      if (result.success) expect(result.data.specialty).toBe('Enfermagem');
    }
  });

  it('rejects text exceeding the documented field limits', () => {
    expect(
      clinicalEventSchema.safeParse({ ...validEvent, title: 'x'.repeat(181) })
        .success,
    ).toBe(false);
    expect(
      clinicalEventSchema.safeParse({
        ...validEvent,
        professionalName: 'x'.repeat(161),
      }).success,
    ).toBe(false);
  });
});
