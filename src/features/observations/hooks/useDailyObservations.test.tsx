import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseMock } from '../../../../tests/support/supabaseMock';
import { createQueryWrapper } from '../../../../tests/support/queryWrapper';
import {
  useCreateDailyObservation,
  useDailyObservations,
} from './useDailyObservations';
import type { DailyObservationFormValues } from '../schemas/daily-observation.schema';

const state = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => state.client }));

describe('daily observation hooks', () => {
  beforeEach(() => {
    state.client = undefined;
  });

  it('loads recent observations and records optional fields as null when omitted', async () => {
    const backend = createSupabaseMock((call) => ({
      data:
        call.table === 'daily_observations' && call.operation === 'select'
          ? [{ id: 'obs-1' }]
          : { id: 'obs-2' },
      error: null,
    }));
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useDailyObservations('patient-1'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.data).toEqual([{ id: 'obs-1' }]));
    expect(backend.calls[0].filters).toContainEqual(['limit', 14]);
    const { result: mutation } = renderHook(
      () => useCreateDailyObservation('patient-1'),
      { wrapper },
    );
    const values: DailyObservationFormValues = {
      date: '2026-12-17',
      shift: '',
      mood: 'Calm',
      lucidity: '',
      notes: '',
    };
    await act(async () => mutation.current.mutateAsync(values));
    expect(backend.calls[1]).toMatchObject({
      operation: 'insert',
      payload: {
        patient_id: 'patient-1',
        date: '2026-12-17',
        shift: null,
        mood: 'Calm',
        recorded_by_id: null,
      },
    });
    expect(invalidate).toHaveBeenCalledOnce();
  });

  it('propagates read and insert errors', async () => {
    const backend = createSupabaseMock(() => ({
      data: null,
      error: { message: 'observations unavailable' },
    }));
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useDailyObservations('patient-1'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const { result: mutation } = renderHook(
      () => useCreateDailyObservation('patient-1'),
      { wrapper },
    );
    const values: DailyObservationFormValues = {
      date: '2026-12-17',
      shift: 'M',
      mood: '',
      lucidity: '',
      notes: '',
    };
    await expect(mutation.current.mutateAsync(values)).rejects.toMatchObject({
      message: 'observations unavailable',
    });
  });
});
