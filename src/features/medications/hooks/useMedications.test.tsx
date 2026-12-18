import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseMock } from '../../../../tests/support/supabaseMock';
import { createQueryWrapper } from '../../../../tests/support/queryWrapper';
import {
  useDeactivateMedication,
  useMedications,
  useSaveMedication,
} from './useMedications';
import type { MedicationFormValues } from '../schemas/medication.schema';

const state = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => state.client }));

const medication = { id: 'med-1', name: 'Dipyrone', active: true };
const schedule = {
  id: 'schedule-1',
  medication_id: 'med-1',
  shift: 'M',
  target_time: '08:00',
};
const values: MedicationFormValues = {
  name: 'Dipyrone',
  dosage: '500 mg',
  unit: 'tablet',
  prescribingDoctor: '',
  instructions: '',
  shift: 'T',
  targetTime: '14:00',
};

function createMedicationBackend(failingCall?: string) {
  return createSupabaseMock((call) => {
    const callType = `${call.table}:${call.operation}:${call.terminal ?? ''}`;
    if (callType === failingCall) {
      return { data: null, error: { message: `${callType} failed` } };
    }
    if (call.table === 'medications' && call.operation === 'insert') {
      return { data: medication, error: null };
    }
    if (call.table === 'medications' && call.operation === 'update') {
      return { data: medication, error: null };
    }
    if (call.table === 'medications') {
      return { data: [medication], error: null };
    }
    if (call.table === 'care_schedules' && call.terminal === 'maybeSingle') {
      return { data: null, error: null };
    }
    return { data: [], error: null };
  });
}

describe('medication hooks', () => {
  beforeEach(() => {
    state.client = undefined;
  });

  it('joins medications to their active schedules and creates a new prescription', async () => {
    const backend = createSupabaseMock((call) => {
      if (
        call.table === 'medications' &&
        call.operation === 'insert' &&
        call.terminal === 'single'
      )
        return { data: medication, error: null };
      if (call.table === 'medications')
        return { data: [medication], error: null };
      if (call.table === 'care_schedules' && call.terminal === 'maybeSingle')
        return { data: null, error: null };
      if (call.table === 'care_schedules')
        return { data: [schedule], error: null };
      return { data: null, error: null };
    });
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useMedications('patient-1'), {
      wrapper,
    });
    await waitFor(() =>
      expect(result.current.data?.[0]?.schedule).toEqual(schedule),
    );
    const { result: save } = renderHook(() => useSaveMedication('patient-1'), {
      wrapper,
    });
    await act(async () => save.current.mutateAsync({ values }));
    expect(backend.calls).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          table: 'medications',
          operation: 'insert',
          payload: expect.objectContaining({
            patient_id: 'patient-1',
            active: true,
          }),
        }),
        expect.objectContaining({
          table: 'care_schedules',
          operation: 'insert',
          payload: expect.objectContaining({
            title: 'Dipyrone',
            shift: 'T',
            target_time: '14:00',
          }),
        }),
      ]),
    );
    expect(invalidate).toHaveBeenCalledOnce();
  });

  it('updates an existing prescription and schedule, then deactivates both', async () => {
    const backend = createSupabaseMock((call) => {
      if (
        call.table === 'medications' &&
        call.operation === 'update' &&
        call.terminal === 'single'
      )
        return { data: medication, error: null };
      if (call.table === 'care_schedules' && call.terminal === 'maybeSingle')
        return { data: { id: 'schedule-1' }, error: null };
      return { data: null, error: null };
    });
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result: save } = renderHook(() => useSaveMedication('patient-1'), {
      wrapper,
    });
    await act(async () =>
      save.current.mutateAsync({ values, medicationId: 'med-1' }),
    );
    const { result: deactivate } = renderHook(
      () => useDeactivateMedication('patient-1'),
      { wrapper },
    );
    await act(async () => deactivate.current.mutateAsync('med-1'));
    expect(backend.calls).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          table: 'medications',
          operation: 'update',
          payload: expect.objectContaining({ prescribing_doctor: '' }),
        }),
        expect.objectContaining({
          table: 'care_schedules',
          operation: 'update',
          payload: expect.objectContaining({ active: true }),
        }),
        expect.objectContaining({
          table: 'care_schedules',
          operation: 'update',
          payload: expect.objectContaining({ active: false }),
        }),
      ]),
    );
  });

  it('fails the medication query when schedule lookup returns an error', async () => {
    const backend = createSupabaseMock((call) =>
      call.table === 'care_schedules'
        ? { data: null, error: { message: 'schedule unavailable' } }
        : { data: [medication], error: null },
    );
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useMedications('patient-1'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({
      message: 'schedule unavailable',
    });
  });

  it('returns no schedule when none matches and reports medication query errors', async () => {
    const backend = createSupabaseMock((call) => {
      if (call.table === 'medications') {
        return { data: [medication], error: null };
      }
      return {
        data: [{ ...schedule, medication_id: 'another-medication' }],
        error: null,
      };
    });
    state.client = backend.client;
    const query = createQueryWrapper();
    const { result } = renderHook(() => useMedications('patient-1'), {
      wrapper: query.wrapper,
    });
    await waitFor(() => expect(result.current.data?.[0]?.schedule).toBeNull());

    const failedBackend = createSupabaseMock((call) =>
      call.table === 'medications'
        ? { data: null, error: { message: 'medications unavailable' } }
        : { data: [], error: null },
    );
    state.client = failedBackend.client;
    const failedQuery = createQueryWrapper();
    const { result: failed } = renderHook(() => useMedications('patient-1'), {
      wrapper: failedQuery.wrapper,
    });
    await waitFor(() =>
      expect(failed.current.error).toMatchObject({
        message: 'medications unavailable',
      }),
    );
  });

  it.each([
    'medications:insert:single',
    'care_schedules:select:maybeSingle',
    'care_schedules:insert:',
  ])('reports save failures at the %s boundary', async (failure) => {
    const backend = createMedicationBackend(failure);
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useSaveMedication('patient-1'), {
      wrapper,
    });

    await expect(result.current.mutateAsync({ values })).rejects.toMatchObject({
      message: `${failure} failed`,
    });
  });

  it('reports medication and schedule deactivation errors', async () => {
    for (const failure of ['medications:update:', 'care_schedules:update:']) {
      const backend = createMedicationBackend(failure);
      state.client = backend.client;
      const { wrapper } = createQueryWrapper();
      const { result } = renderHook(
        () => useDeactivateMedication('patient-1'),
        { wrapper },
      );

      await expect(result.current.mutateAsync('med-1')).rejects.toMatchObject({
        message: `${failure} failed`,
      });
    }
  });

  it('rejects medication writes when Supabase is not configured', async () => {
    state.client = undefined;
    const { wrapper } = createQueryWrapper();
    const { result: save } = renderHook(() => useSaveMedication('patient-1'), {
      wrapper,
    });
    const { result: deactivate } = renderHook(
      () => useDeactivateMedication('patient-1'),
      { wrapper },
    );

    await expect(save.current.mutateAsync({ values })).rejects.toThrow(
      'A conexão com o banco de dados não está configurada.',
    );
    await expect(deactivate.current.mutateAsync('med-1')).rejects.toThrow(
      'A conexão com o banco de dados não está configurada.',
    );
  });
});
