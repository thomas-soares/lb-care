'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { Tables } from '@/lib/supabase/database.types';
import type { DailyObservationFormValues } from '../schemas/daily-observation.schema';
import { observationKeys } from '../services/observation-keys';

export function useDailyObservations(patientId: string | undefined) {
  const supabase = createClient();

  return useQuery({
    queryKey: observationKeys.patient(patientId ?? ''),
    enabled: Boolean(supabase && patientId),
    queryFn: async (): Promise<Tables<'daily_observations'>[]> => {
      if (!supabase || !patientId) throw new Error('Paciente não selecionado.');
      const { data, error } = await supabase
        .from('daily_observations')
        .select('*')
        .eq('patient_id', patientId)
        .order('date', { ascending: false })
        .limit(14);
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateDailyObservation(patientId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: DailyObservationFormValues) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('daily_observations')
        .insert({
          patient_id: patientId,
          date: values.date,
          shift: values.shift || null,
          mood: values.mood,
          lucidity: values.lucidity,
          notes: values.notes,
          recorded_by_id: userData.user?.id ?? null,
        })
        .select('*')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: observationKeys.patient(patientId),
      });
    },
  });
}
