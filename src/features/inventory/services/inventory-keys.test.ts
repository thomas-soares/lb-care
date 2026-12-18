import { describe, expect, it } from 'vitest';
import { inventoryKeys } from './inventory-keys';

describe('inventoryKeys', () => {
  it('builds inventory keys scoped to a patient', () => {
    expect(inventoryKeys.all).toEqual(['inventory']);
    expect(inventoryKeys.patient('patient-1')).toEqual([
      'inventory',
      'patient-1',
    ]);
  });
});
