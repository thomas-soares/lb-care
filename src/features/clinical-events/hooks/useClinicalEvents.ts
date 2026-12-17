'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { Tables } from '@/lib/supabase/database.types';
import type { ClinicalEventFormValues } from '../schemas/clinical-event.schema';
import { clinicalEventKeys } from '../services/clinical-event-keys';

export type ClinicalEventFilter =
  'all' | Tables<'clinical_events'>['event_type'];

export function useClinicalEvents(
  patientId: string | undefined,
  filter: ClinicalEventFilter,
) {
  const supabase = createClient();

  return useQuery({
    queryKey: clinicalEventKeys.list(patientId ?? '', filter),
    enabled: Boolean(supabase && patientId),
    queryFn: async (): Promise<Tables<'clinical_events'>[]> => {
      if (!supabase || !patientId) throw new Error('Paciente não selecionado.');
      let query = supabase
        .from('clinical_events')
        .select('*')
        .eq('patient_id', patientId)
        .order('occurred_at', { ascending: false });
      if (filter !== 'all') query = query.eq('event_type', filter);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateClinicalEvent(patientId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: ClinicalEventFormValues) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { data, error } = await supabase
        .from('clinical_events')
        .insert({
          patient_id: patientId,
          event_type: values.eventType,
          program_tag:
            values.eventType === 'home_visit' ? 'melhor_em_casa' : null,
          title: values.title,
          professional_name: values.professionalName,
          specialty: values.specialty,
          location: values.location,
          occurred_at: new Date(values.occurredAt).toISOString(),
          status: values.status,
          summary_notes: values.summaryNotes,
          updated_at: new Date().toISOString(),
        })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: clinicalEventKeys.patient(patientId),
      });
    },
  });
}
