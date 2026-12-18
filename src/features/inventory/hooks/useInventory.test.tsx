import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseMock } from '../../../../tests/support/supabaseMock';
import { createQueryWrapper } from '../../../../tests/support/queryWrapper';
import {
  useCreateInventoryItem,
  useInventoryItems,
  useRecordInventoryMovement,
} from './useInventory';
import type {
  InventoryItemFormValues,
  InventoryMovementFormValues,
} from '../schemas/inventory.schema';

const state = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => state.client }));

describe('inventory hooks', () => {
  beforeEach(() => {
    state.client = undefined;
  });

  it('loads patient stock and creates an item with numeric quantities', async () => {
    const backend = createSupabaseMock(
      (call) => ({
        data: call.table === 'inventory_items' ? [{ id: 'stock-1' }] : null,
        error: null,
      }),
      () => ({ data: 'created', error: null }),
    );
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useInventoryItems('patient-1'), {
      wrapper,
    });
    await waitFor(() =>
      expect(result.current.data).toEqual([{ id: 'stock-1' }]),
    );
    const { result: mutation } = renderHook(
      () => useCreateInventoryItem('patient-1'),
      { wrapper },
    );
    const values: InventoryItemFormValues = {
      itemType: 'diaper',
      medicationId: '',
      name: 'Diaper',
      unit: 'units',
      initialQuantity: '12',
      minAlertQuantity: '3',
      source: 'purchased',
    };
    await act(async () => mutation.current.mutateAsync(values));
    expect(backend.rpcCalls[0]).toEqual({
      name: 'create_inventory_item',
      args: {
        p_patient_id: 'patient-1',
        p_item_type: 'diaper',
        p_medication_id: null,
        p_name: 'Diaper',
        p_unit: 'units',
        p_initial_quantity: 12,
        p_min_alert_quantity: 3,
        p_source: 'purchased',
      },
    });
    expect(invalidate).toHaveBeenCalledOnce();
  });

  it('records inbound, outbound, and adjustment movements through the mutation contract', async () => {
    const backend = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: 'movement', error: null }),
    );
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(
      () => useRecordInventoryMovement('patient-1'),
      { wrapper },
    );
    for (const movementType of ['in', 'out', 'adjustment']) {
      const values: InventoryMovementFormValues = {
        movementType:
          movementType as InventoryMovementFormValues['movementType'],
        quantity: '2.5',
        source: 'manual',
        notes: '',
      };
      await act(async () =>
        result.current.mutateAsync({ inventoryItemId: 'stock-1', values }),
      );
    }
    expect(backend.rpcCalls.map(({ args }) => args)).toEqual(
      ['in', 'out', 'adjustment'].map((movementType) => ({
        p_inventory_item_id: 'stock-1',
        p_movement_type: movementType,
        p_quantity: 2.5,
        p_source: 'manual',
        p_notes: '',
      })),
    );
    expect(invalidate).toHaveBeenCalledTimes(3);
  });

  it('keeps query and mutation failures visible to callers', async () => {
    const backend = createSupabaseMock(
      () => ({ data: null, error: { message: 'stock unavailable' } }),
      () => ({ data: null, error: { message: 'stock unavailable' } }),
    );
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useInventoryItems('patient-1'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const { result: mutation } = renderHook(
      () => useCreateInventoryItem('patient-1'),
      { wrapper },
    );
    const values: InventoryItemFormValues = {
      itemType: 'diaper',
      medicationId: '',
      name: 'Item',
      unit: 'unit',
      initialQuantity: '0',
      minAlertQuantity: '0',
      source: 'manual',
    };
    await expect(mutation.current.mutateAsync(values)).rejects.toMatchObject({
      message: 'stock unavailable',
    });
  });

  it('treats blank optional quantities as zero and rejects a movement error', async () => {
    const backend = createSupabaseMock(
      () => ({ data: [], error: null }),
      (name) =>
        name === 'record_inventory_movement'
          ? { data: null, error: { message: 'movement unavailable' } }
          : { data: 'created', error: null },
    );
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result: create } = renderHook(
      () => useCreateInventoryItem('patient-1'),
      { wrapper },
    );
    const values: InventoryItemFormValues = {
      itemType: 'diaper',
      medicationId: '',
      name: 'Diaper',
      unit: 'units',
      initialQuantity: '',
      minAlertQuantity: '',
      source: 'manual',
    };
    await act(async () => create.current.mutateAsync(values));
    expect(backend.rpcCalls[0]?.args).toMatchObject({
      p_initial_quantity: 0,
      p_min_alert_quantity: 0,
    });

    const { result: movement } = renderHook(
      () => useRecordInventoryMovement('patient-1'),
      { wrapper },
    );
    const movementValues: InventoryMovementFormValues = {
      movementType: 'out',
      quantity: '1',
      source: 'manual',
      notes: '',
    };
    await expect(
      movement.current.mutateAsync({
        inventoryItemId: 'stock-1',
        values: movementValues,
      }),
    ).rejects.toMatchObject({ message: 'movement unavailable' });
  });

  it('rejects stock mutations when Supabase is not configured', async () => {
    state.client = undefined;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useCreateInventoryItem('patient-1'), {
      wrapper,
    });
    const values: InventoryItemFormValues = {
      itemType: 'diaper',
      medicationId: '',
      name: 'Diaper',
      unit: 'units',
      initialQuantity: '1',
      minAlertQuantity: '0',
      source: 'manual',
    };

    await expect(result.current.mutateAsync(values)).rejects.toThrow(
      'A conexão com o banco de dados não está configurada.',
    );
  });
});
