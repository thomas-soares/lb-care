import { describe, expect, it } from 'vitest';
import { patientSchema } from './patient.schema';

describe('patientSchema', () => {
  it('requires a patient name', () => {
    expect(
      patientSchema.safeParse({
        name: '  ',
        isMelhorEmCasa: false,
      }).success,
    ).toBe(false);
  });

  it('accepts a patient with Melhor em Casa status and a water goal', () => {
    expect(
      patientSchema.safeParse({
        name: 'Pessoa assistida',
        isMelhorEmCasa: true,
        melhorEmCasaStartDate: '2026-12-01',
        dailyWaterGoalMl: '1500',
      }).success,
    ).toBe(true);
  });

  it('rejects a non-positive water goal', () => {
    expect(
      patientSchema.safeParse({
        name: 'Pessoa assistida',
        isMelhorEmCasa: false,
        dailyWaterGoalMl: '0',
      }).success,
    ).toBe(false);
  });

  it('accepts an omitted optional water goal and trims patient notes', () => {
    const result = patientSchema.safeParse({
      name: 'Pessoa assistida',
      isMelhorEmCasa: false,
      notes: '  Observação  ',
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.notes).toBe('Observação');
  });

  it('requires an integer positive water goal', () => {
    for (const dailyWaterGoalMl of ['0', '-2', '1.5', 'invalid']) {
      expect(
        patientSchema.safeParse({
          name: 'Pessoa assistida',
          isMelhorEmCasa: false,
          dailyWaterGoalMl,
        }).success,
      ).toBe(false);
    }
  });
});
