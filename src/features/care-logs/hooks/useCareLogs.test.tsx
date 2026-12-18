import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseMock } from '../../../../tests/support/supabaseMock';
import { createQueryWrapper } from '../../../../tests/support/queryWrapper';
import { useCareLogsForDay, useCreateCareLog } from './useCareLogs';
import type { CareLogFormValues } from '../schemas/care-log.schema';

const state = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => state.client }));

describe('care log hooks', () => {
  beforeEach(() => {
    state.client = undefined;
  });

  it('loads one patient day in chronological order and creates a log', async () => {
    const backend = createSupabaseMock((call) => ({
      data: call.table === 'care_logs' ? [{ id: 'log-1' }] : [],
      error: null,
    }));
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result: query } = renderHook(
      () => useCareLogsForDay('patient-1', '2026-12-17'),
      { wrapper },
    );
    await waitFor(() => expect(query.current.data).toEqual([{ id: 'log-1' }]));
    expect(backend.calls[0].filters).toEqual(
      expect.arrayContaining([
        ['eq', 'patient_id', 'patient-1'],
        ['gte', 'performed_at', expect.any(String)],
        ['lt', 'performed_at', expect.any(String)],
      ]),
    );

    const { result: mutation } = renderHook(
      () => useCreateCareLog('patient-1'),
      { wrapper },
    );
    const values: CareLogFormValues = {
      category: 'water',
      shift: 'M',
      performedAt: '2026-12-17T08:30',
      performedByName: 'Caregiver',
      notes: '',
      medicationId: '',
      volumeMl: '250',
      infusionType: '',
      flushWaterMl: '50',
      diaperType: '',
      aspect: '',
      location: '',
      dressingType: '',
      woundAspect: '',
      consumeInventory: true,
      inventoryItemId: 'stock-1',
      inventoryQuantity: '2',
    };
    await act(async () =>
      mutation.current.mutateAsync(values satisfies CareLogFormValues),
    );
    expect(backend.rpcCalls[0]).toMatchObject({
      name: 'record_care_log',
      args: {
        p_log: expect.objectContaining({
          volume_ml: 250,
          flush_water_ml: 50,
          performed_by_name: 'Caregiver',
        }),
        p_inventory_item_id: 'stock-1',
        p_consumed_quantity: 2,
      },
    });
    expect(invalidate).toHaveBeenCalledTimes(3);
  });

  it('rejects inventory consumption without an item and surfaces backend errors', async () => {
    const backend = createSupabaseMock(
      () => ({ data: [], error: null }),
      () => ({ data: null, error: { message: 'database unavailable' } }),
    );
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useCreateCareLog('patient-1'), {
      wrapper,
    });
    const validValues: CareLogFormValues = {
      category: 'medication',
      shift: 'M',
      performedAt: '2026-12-17T08:30',
      performedByName: 'Caregiver',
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
      consumeInventory: true,
      inventoryItemId: '',
      inventoryQuantity: '1',
    };
    await expect(result.current.mutateAsync(validValues)).rejects.toThrow(
      'Selecione um item de estoque',
    );
    await expect(
      result.current.mutateAsync({ ...validValues, consumeInventory: false }),
    ).rejects.toMatchObject({ message: 'database unavailable' });
  });

  it('reports query errors', async () => {
    const backend = createSupabaseMock(() => ({
      data: [],
      error: { message: 'logs unavailable' },
    }));
    state.client = backend.client;
    const errorQuery = createQueryWrapper();
    const { result } = renderHook(
      () => useCareLogsForDay('patient-1', '2026-12-17'),
      { wrapper: errorQuery.wrapper },
    );
    await waitFor(() =>
      expect(result.current.error).toMatchObject({
        message: 'logs unavailable',
      }),
    );
  });

  it('rejects writes when the Supabase client is unavailable', async () => {
    state.client = undefined;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useCreateCareLog('patient-1'), {
      wrapper,
    });
    const values: CareLogFormValues = {
      category: 'water',
      shift: 'M',
      performedAt: '2026-12-17T08:30',
      performedByName: 'Caregiver',
      notes: '',
      medicationId: '',
      volumeMl: '250',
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

    await expect(result.current.mutateAsync(values)).rejects.toThrow(
      'A conexão com o banco de dados não está configurada.',
    );
  });
});
