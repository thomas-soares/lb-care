'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { Tables } from '@/lib/supabase/database.types';
import type { MedicationFormValues } from '../schemas/medication.schema';
import { medicationKeys } from '../services/medication-keys';

export function useMedications(patientId: string | undefined) {
  const supabase = createClient();

  return useQuery({
    queryKey: medicationKeys.patient(patientId ?? ''),
    enabled: Boolean(supabase && patientId),
    queryFn: async (): Promise<
      (Tables<'medications'> & { schedule: Tables<'care_schedules'> | null })[]
    > => {
      if (!supabase || !patientId) throw new Error('Paciente não selecionado.');
      const [
        { data: medications, error },
        { data: schedules, error: scheduleError },
      ] = await Promise.all([
        supabase
          .from('medications')
          .select('*')
          .eq('patient_id', patientId)
          .order('name', { ascending: true }),
        supabase
          .from('care_schedules')
          .select('*')
          .eq('patient_id', patientId)
          .eq('category', 'medication')
          .eq('active', true),
      ]);

      if (error) throw error;
      if (scheduleError) throw scheduleError;
      return medications.map((medication) => ({
        ...medication,
        schedule:
          schedules.find(
            (schedule) => schedule.medication_id === medication.id,
          ) ?? null,
      }));
    },
  });
}

export function useSaveMedication(patientId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      values,
      medicationId,
    }: {
      values: MedicationFormValues;
      medicationId?: string;
    }) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const medicationValues = {
        name: values.name,
        dosage: values.dosage,
        unit: values.unit,
        prescribing_doctor: values.prescribingDoctor,
        instructions: values.instructions,
        updated_at: new Date().toISOString(),
      };
      const result = medicationId
        ? await supabase
            .from('medications')
            .update(medicationValues)
            .eq('id', medicationId)
            .select('*')
            .single()
        : await supabase
            .from('medications')
            .insert({
              patient_id: patientId,
              ...medicationValues,
              active: true,
            })
            .select('*')
            .single();

      if (result.error) throw result.error;
      const medication = result.data;
      const { data: schedule, error: scheduleError } = await supabase
        .from('care_schedules')
        .select('id')
        .eq('patient_id', patientId)
        .eq('medication_id', medication.id)
        .limit(1)
        .maybeSingle();

      if (scheduleError) throw scheduleError;
      const scheduleValues = {
        category: 'medication' as const,
        medication_id: medication.id,
        title: medication.name,
        shift: values.shift,
        target_time: values.targetTime,
        active: true,
        updated_at: new Date().toISOString(),
      };
      const scheduleResult = schedule
        ? await supabase
            .from('care_schedules')
            .update(scheduleValues)
            .eq('id', schedule.id)
        : await supabase
            .from('care_schedules')
            .insert({ patient_id: patientId, ...scheduleValues });

      if (scheduleResult.error) throw scheduleResult.error;
      return medication;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: medicationKeys.patient(patientId),
      });
    },
  });
}

export function useDeactivateMedication(patientId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (medicationId: string) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { error } = await supabase
        .from('medications')
        .update({ active: false, updated_at: new Date().toISOString() })
        .eq('id', medicationId);
      if (error) throw error;

      const { error: scheduleError } = await supabase
        .from('care_schedules')
        .update({ active: false, updated_at: new Date().toISOString() })
        .eq('patient_id', patientId)
        .eq('medication_id', medicationId);
      if (scheduleError) throw scheduleError;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: medicationKeys.patient(patientId),
      });
    },
  });
}
