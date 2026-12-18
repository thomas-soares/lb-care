import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseMock } from '../../../../tests/support/supabaseMock';
import { createQueryWrapper } from '../../../../tests/support/queryWrapper';
import {
  patientKeys,
  useCreatePatient,
  useCurrentPatient,
  useUpdatePatient,
} from './useCurrentPatient';
import type { PatientFormValues } from '../schemas/patient.schema';

const state = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => state.client }));

describe('current patient hooks', () => {
  beforeEach(() => {
    state.client = undefined;
  });

  it('returns the oldest patient and returns null when none exist', async () => {
    const patient = { id: 'patient-1', name: 'Maria' };
    const backend = createSupabaseMock(() => ({
      data: [patient],
      error: null,
    }));
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useCurrentPatient(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(patient));
    expect(backend.calls[0].filters).toContainEqual(['limit', 2]);

    const emptyBackend = createSupabaseMock(() => ({ data: [], error: null }));
    state.client = emptyBackend.client;
    const emptyQueryClient = createQueryWrapper();
    const { result: empty } = renderHook(() => useCurrentPatient(), {
      wrapper: emptyQueryClient.wrapper,
    });
    await waitFor(() => expect(empty.current.data).toBeNull());
  });

  it('creates a patient and invalidates the patient list', async () => {
    const backend = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: 'patient-1', error: null }),
    );
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useCreatePatient(), { wrapper });
    const values: PatientFormValues = {
      name: 'Maria',
      birthDate: '',
      isMelhorEmCasa: true,
      melhorEmCasaStartDate: '',
      melhorEmCasaNotes: '',
      dailyWaterGoalMl: '1500',
      notes: '',
    };
    await act(async () => result.current.mutateAsync(values));
    expect(backend.rpcCalls[0]).toEqual({
      name: 'create_patient_for_current_caregiver',
      args: expect.objectContaining({
        patient_name: 'Maria',
        patient_birth_date: null,
        patient_daily_water_goal_ml: 1500,
      }),
    });
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: patientKeys.all }),
    );
  });

  it('updates program enrollment and normalizes empty optional values', async () => {
    const backend = createSupabaseMock(() => ({ data: null, error: null }));
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUpdatePatient(), { wrapper });
    await act(async () =>
      result.current.mutateAsync({
        patientId: 'patient-1',
        values: {
          isMelhorEmCasa: false,
          melhorEmCasaStartDate: '',
          melhorEmCasaNotes: '',
        },
      }),
    );
    expect(backend.calls[0]).toMatchObject({
      table: 'patients',
      operation: 'update',
      payload: {
        is_melhor_em_casa: false,
        melhor_em_casa_start_date: null,
        melhor_em_casa_notes: '',
      },
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: patientKeys.all });
  });

  it('propagates patient read and creation errors', async () => {
    const backend = createSupabaseMock(
      () => ({ data: null, error: { message: 'patient unavailable' } }),
      () => ({ data: null, error: { message: 'create failed' } }),
    );
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useCurrentPatient(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const { result: create } = renderHook(() => useCreatePatient(), {
      wrapper,
    });
    const values: PatientFormValues = {
      name: 'Maria',
      birthDate: '',
      isMelhorEmCasa: false,
      melhorEmCasaStartDate: '',
      melhorEmCasaNotes: '',
      dailyWaterGoalMl: '',
      notes: '',
    };
    await expect(create.current.mutateAsync(values)).rejects.toMatchObject({
      message: 'create failed',
    });
  });
});
