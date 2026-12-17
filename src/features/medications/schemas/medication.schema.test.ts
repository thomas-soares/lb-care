import { describe, expect, it } from 'vitest';
import { medicationSchema } from './medication.schema';

describe('medicationSchema', () => {
  it('requires the medicine name and dosage', () => {
    expect(
      medicationSchema.safeParse({
        name: '',
        dosage: '',
        unit: 'comprimido',
        prescribingDoctor: '',
        instructions: '',
        shift: 'M',
        targetTime: '08:00',
      }).success,
    ).toBe(false);
  });

  it('accepts a prescription with its schedule and prescriber', () => {
    expect(
      medicationSchema.safeParse({
        name: 'Medicamento',
        dosage: '1 comprimido',
        unit: 'comprimido',
        prescribingDoctor: 'Profissional responsável',
        instructions: 'Após a refeição',
        shift: 'M',
        targetTime: '08:00',
      }).success,
    ).toBe(true);
  });
});
