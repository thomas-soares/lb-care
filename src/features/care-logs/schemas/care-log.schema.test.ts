import { describe, expect, it } from 'vitest';
import { careLogSchema } from './care-log.schema';

const validBase = {
  category: 'medication',
  shift: 'M',
  performedAt: '2026-12-17T08:30',
  performedByName: 'Cuidador',
  notes: '',
  medicationId: '',
  volumeMl: '',
  infusionType: '',
  flushWaterMl: '',
  diaperType: '',
  aspect: '',
  location: '',
  dressingType: '',
  woundAspect: '',
  consumeInventory: false,
  inventoryItemId: '',
  inventoryQuantity: '1',
};

describe('careLogSchema', () => {
  it('accepts a medication record with its required common fields', () => {
    expect(careLogSchema.safeParse(validBase).success).toBe(true);
  });

  it('requires a positive volume for water and enteral diet records', () => {
    const waterResult = careLogSchema.safeParse({
      ...validBase,
      category: 'water',
    });
    const dietResult = careLogSchema.safeParse({
      ...validBase,
      category: 'enteral_diet',
      volumeMl: '250',
    });

    expect(waterResult.success).toBe(false);
    expect(dietResult.success).toBe(true);
    expect(
      careLogSchema.safeParse({
        ...validBase,
        category: 'water',
        volumeMl: 'not-a-number',
      }).success,
    ).toBe(false);
  });

  it('accepts zero flush water and rejects negative or non-numeric flush values', () => {
    for (const flushWaterMl of ['0', '12.5']) {
      expect(
        careLogSchema.safeParse({ ...validBase, flushWaterMl }).success,
      ).toBe(true);
    }
    for (const flushWaterMl of ['-1', 'invalid']) {
      expect(
        careLogSchema.safeParse({ ...validBase, flushWaterMl }).success,
      ).toBe(false);
    }
  });

  it('requires a diaper type and dressing location for those categories', () => {
    const diaperResult = careLogSchema.safeParse({
      ...validBase,
      category: 'diaper',
    });
    const dressingResult = careLogSchema.safeParse({
      ...validBase,
      category: 'dressing',
      location: 'Calcanhar',
    });

    expect(diaperResult.success).toBe(false);
    expect(dressingResult.success).toBe(true);
  });

  it('requires a linked item and positive quantity before reducing inventory', () => {
    const result = careLogSchema.safeParse({
      ...validBase,
      category: 'diaper',
      diaperType: 'urine',
      consumeInventory: true,
      inventoryQuantity: '0',
    });

    expect(result.success).toBe(false);
  });

  it('accepts inventory usage only with an item and a positive quantity', () => {
    const result = careLogSchema.safeParse({
      ...validBase,
      consumeInventory: true,
      inventoryItemId: '7bc00743-6e10-4d46-887f-1ebfa5d5f724',
      inventoryQuantity: '2',
    });

    expect(result.success).toBe(true);
  });

  it('requires a dressing location and a diaper type for their categories', () => {
    expect(
      careLogSchema.safeParse({
        ...validBase,
        category: 'diaper',
        diaperType: 'urine',
      }).success,
    ).toBe(true);
    expect(
      careLogSchema.safeParse({
        ...validBase,
        category: 'dressing',
        location: '',
      }).success,
    ).toBe(false);
  });
});
