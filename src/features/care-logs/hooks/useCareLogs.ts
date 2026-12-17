'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { patientKeys } from '@/features/patients/hooks/useCurrentPatient';
import { createClient } from '@/lib/supabase/client';
import type { Json, Tables } from '@/lib/supabase/database.types';
import type { CareLogFormValues } from '../schemas/care-log.schema';
import { careLogKeys } from '../services/care-log-keys';
import { inventoryKeys } from '@/features/inventory/services/inventory-keys';

function localDayRange(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const start = new Date(year, month - 1, day);
  const end = new Date(year, month - 1, day + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function useCareLogsForDay(patientId: string | undefined, date: string) {
  const supabase = createClient();

  return useQuery({
    queryKey: careLogKeys.day(patientId ?? '', date),
    enabled: Boolean(supabase && patientId),
    queryFn: async (): Promise<Tables<'care_logs'>[]> => {
      if (!supabase || !patientId) throw new Error('Paciente não selecionado.');
      const range = localDayRange(date);
      const { data, error } = await supabase
        .from('care_logs')
        .select('*')
        .eq('patient_id', patientId)
        .gte('performed_at', range.start)
        .lt('performed_at', range.end)
        .order('performed_at', { ascending: true });

      if (error) throw error;
      return data;
    },
  });
}

export function useCreateCareLog(patientId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: CareLogFormValues) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      if (values.consumeInventory && !values.inventoryItemId) {
        throw new Error(
          'Selecione um item de estoque para registrar o consumo.',
        );
      }
      const volume = values.volumeMl ? Number(values.volumeMl) : null;
      const flushWater = values.flushWaterMl
        ? Number(values.flushWaterMl)
        : null;
      const logData = {
        patient_id: patientId,
        category: values.category,
        shift: values.shift,
        performed_at: new Date(values.performedAt).toISOString(),
        performed_by_name: values.performedByName,
        status: 'done',
        notes: values.notes,
        medication_id: values.medicationId || null,
        volume_ml: volume,
        infusion_type: values.infusionType || null,
        flush_water_ml: flushWater,
        diaper_type: values.diaperType || null,
        aspect: values.aspect,
        location: values.location,
        dressing_type: values.dressingType,
        wound_aspect: values.woundAspect,
      } satisfies Json;
      const { data, error } = await supabase.rpc('record_care_log', {
        p_log: logData,
        p_inventory_item_id: values.consumeInventory
          ? values.inventoryItemId
          : null,
        p_consumed_quantity: values.consumeInventory
          ? Number(values.inventoryQuantity)
          : null,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: careLogKeys.patient(patientId),
      });
      await queryClient.invalidateQueries({ queryKey: patientKeys.all });
      await queryClient.invalidateQueries({
        queryKey: inventoryKeys.patient(patientId),
      });
    },
  });
}
