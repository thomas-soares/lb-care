import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseMock } from '../../../../tests/support/supabaseMock';
import { createQueryWrapper } from '../../../../tests/support/queryWrapper';
import { useClinicalEvents, useCreateClinicalEvent } from './useClinicalEvents';
import type { ClinicalEventFormValues } from '../schemas/clinical-event.schema';

const state = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => state.client }));

describe('clinical event hooks', () => {
  beforeEach(() => {
    state.client = undefined;
  });

  it('filters events by type and maps a consultation into the database record', async () => {
    const backend = createSupabaseMock((call) => ({
      data: call.table === 'clinical_events' ? [{ id: 'event-1' }] : null,
      error: null,
    }));
    state.client = backend.client;
    const { wrapper, queryClient } = createQueryWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(
      () => useClinicalEvents('patient-1', 'exam'),
      { wrapper },
    );
    await waitFor(() =>
      expect(result.current.data).toEqual([{ id: 'event-1' }]),
    );
    expect(backend.calls[0].filters).toContainEqual([
      'eq',
      'event_type',
      'exam',
    ]);

    const { result: mutation } = renderHook(
      () => useCreateClinicalEvent('patient-1'),
      { wrapper },
    );
    const values: ClinicalEventFormValues = {
      eventType: 'consultation',
      title: 'Cardiology',
      professionalName: 'Dr. Silva',
      specialty: 'Cardiology',
      location: '',
      occurredAt: '2026-12-17T10:00',
      status: 'completed',
      summaryNotes: '',
    };
    await act(async () => mutation.current.mutateAsync(values));
    expect(backend.calls[1]).toMatchObject({
      operation: 'insert',
      payload: expect.objectContaining({
        event_type: 'consultation',
        program_tag: null,
        patient_id: 'patient-1',
      }),
    });
    expect(invalidate).toHaveBeenCalledOnce();
  });

  it('reports query failures and tags home visits for the program', async () => {
    const backend = createSupabaseMock(() => ({
      data: null,
      error: { message: 'query failed' },
    }));
    state.client = backend.client;
    const { wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useClinicalEvents('patient-1', 'all'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const { result: mutation } = renderHook(
      () => useCreateClinicalEvent('patient-1'),
      { wrapper },
    );
    const values: ClinicalEventFormValues = {
      eventType: 'home_visit',
      title: 'Home check',
      professionalName: 'Care team',
      specialty: '',
      location: '',
      occurredAt: '2026-12-17T10:00',
      status: 'completed',
      summaryNotes: '',
    };
    await expect(mutation.current.mutateAsync(values)).rejects.toMatchObject({
      message: 'query failed',
    });
    expect(backend.calls.at(-1)?.payload).toMatchObject({
      program_tag: 'melhor_em_casa',
    });
  });
});
