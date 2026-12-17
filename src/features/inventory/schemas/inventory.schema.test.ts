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
});
