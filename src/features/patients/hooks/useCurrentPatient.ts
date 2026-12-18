'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { PatientFormValues } from '../schemas/patient.schema';

export const patientKeys = {
  all: ['patients'] as const,
  current: () => [...patientKeys.all, 'current'] as const,
};

export function useCurrentPatient(enabled = true) {
  const supabase = createClient();

  return useQuery({
    queryKey: patientKeys.current(),
    enabled: Boolean(supabase) && enabled,
    queryFn: async () => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(2);

      if (error) throw error;
      return data[0] ?? null;
    },
  });
}

export function useCreatePatient() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: PatientFormValues) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { data, error } = await supabase.rpc(
        'create_patient_for_current_caregiver',
        {
          patient_name: values.name,
          patient_birth_date: values.birthDate || null,
          patient_is_melhor_em_casa: values.isMelhorEmCasa,
          patient_melhor_em_casa_start_date:
            values.melhorEmCasaStartDate || null,
          patient_melhor_em_casa_notes: values.melhorEmCasaNotes || '',
          patient_daily_water_goal_ml: values.dailyWaterGoalMl
            ? Number(values.dailyWaterGoalMl)
            : null,
          patient_notes: values.notes || '',
        },
      );

      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.all });
    },
  });
}

export function useUpdatePatient() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      patientId,
      values,
    }: {
      patientId: string;
      values: Pick<
        PatientFormValues,
        'isMelhorEmCasa' | 'melhorEmCasaStartDate' | 'melhorEmCasaNotes'
      >;
    }) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { error } = await supabase
        .from('patients')
        .update({
          is_melhor_em_casa: values.isMelhorEmCasa,
          melhor_em_casa_start_date: values.melhorEmCasaStartDate || null,
          melhor_em_casa_notes: values.melhorEmCasaNotes || '',
          updated_at: new Date().toISOString(),
        })
        .eq('id', patientId);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.all });
    },
  });
}
