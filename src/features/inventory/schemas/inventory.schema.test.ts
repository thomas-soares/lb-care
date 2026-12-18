import { describe, expect, it } from 'vitest';
import {
  inventoryItemSchema,
  inventoryMovementSchema,
} from './inventory.schema';

describe('inventory schemas', () => {
  it('requires a medication reference for medication stock', () => {
    expect(
      inventoryItemSchema.safeParse({
        itemType: 'medication',
        medicationId: '',
        name: 'Medicamento',
        unit: 'comprimidos',
        initialQuantity: '10',
        minAlertQuantity: '2',
        source: 'manual',
      }).success,
    ).toBe(false);
  });

  it('accepts a diaper item and rejects zero-quantity movements', () => {
    expect(
      inventoryItemSchema.safeParse({
        itemType: 'diaper',
        medicationId: '',
        name: 'Fralda descartável',
        unit: 'unidades',
        initialQuantity: '20',
        minAlertQuantity: '4',
        source: 'manual',
      }).success,
    ).toBe(true);
    expect(
      inventoryMovementSchema.safeParse({
        movementType: 'in',
        quantity: '0',
        source: 'purchased',
        notes: '',
      }).success,
    ).toBe(false);
  });

  it('accepts medication inventory linked to a medication', () => {
    expect(
      inventoryItemSchema.safeParse({
        itemType: 'medication',
        medicationId: '7bc00743-6e10-4d46-887f-1ebfa5d5f724',
        name: 'Medication',
        unit: 'tablets',
        initialQuantity: '0',
        minAlertQuantity: '',
        source: 'sus_pickup',
      }).success,
    ).toBe(true);
  });

  it('rejects negative and non-numeric inventory quantities', () => {
    for (const [field, value] of [
      ['initialQuantity', '-1'],
      ['initialQuantity', 'invalid'],
      ['minAlertQuantity', '-1'],
      ['minAlertQuantity', 'invalid'],
    ] as const) {
      expect(
        inventoryItemSchema.safeParse({
          itemType: 'diaper',
          medicationId: '',
          name: 'Diaper',
          unit: 'units',
          initialQuantity: '2',
          minAlertQuantity: '1',
          source: 'manual',
          [field]: value,
        }).success,
      ).toBe(false);
    }
  });

  it('accepts valid stock movements and trims notes', () => {
    const result = inventoryMovementSchema.safeParse({
      movementType: 'adjustment',
      quantity: '2.5',
      source: 'care_log_usage',
      notes: '  Updated after count  ',
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.notes).toBe('Updated after count');
  });
});
