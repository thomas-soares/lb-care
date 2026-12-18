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

  it('trims text values and accepts every supported shift', () => {
    for (const shift of ['M', 'T', 'N', 'Md'] as const) {
      const result = medicationSchema.safeParse({
        name: '  Medication  ',
        dosage: '  1 tablet  ',
        unit: '  tablet  ',
        prescribingDoctor: '',
        instructions: '',
        shift,
        targetTime: '08:00',
      });

      expect(result.success).toBe(true);
      if (result.success) expect(result.data.name).toBe('Medication');
    }
  });

  it('rejects medication fields longer than their limits', () => {
    expect(
      medicationSchema.safeParse({
        name: 'x'.repeat(181),
        dosage: '1',
        unit: 'tablet',
        prescribingDoctor: '',
        instructions: '',
        shift: 'M',
        targetTime: '08:00',
      }).success,
    ).toBe(false);
  });
});
