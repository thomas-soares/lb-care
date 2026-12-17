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
});
