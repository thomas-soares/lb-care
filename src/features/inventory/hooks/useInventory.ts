'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { Tables } from '@/lib/supabase/database.types';
import type {
  InventoryItemFormValues,
  InventoryMovementFormValues,
} from '../schemas/inventory.schema';
import { inventoryKeys } from '../services/inventory-keys';

export function useInventoryItems(patientId: string | undefined) {
  const supabase = createClient();

  return useQuery({
    queryKey: inventoryKeys.patient(patientId ?? ''),
    enabled: Boolean(supabase && patientId),
    queryFn: async (): Promise<Tables<'inventory_items'>[]> => {
      if (!supabase || !patientId) throw new Error('Paciente não selecionado.');
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('patient_id', patientId)
        .order('name', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateInventoryItem(patientId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: InventoryItemFormValues) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { data, error } = await supabase.rpc('create_inventory_item', {
        p_patient_id: patientId,
        p_item_type: values.itemType,
        p_medication_id: values.medicationId || null,
        p_name: values.name,
        p_unit: values.unit,
        p_initial_quantity: Number(values.initialQuantity || 0),
        p_min_alert_quantity: Number(values.minAlertQuantity || 0),
        p_source: values.source,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryKeys.patient(patientId),
      });
    },
  });
}

export function useRecordInventoryMovement(patientId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      inventoryItemId,
      values,
    }: {
      inventoryItemId: string;
      values: InventoryMovementFormValues;
    }) => {
      if (!supabase)
        throw new Error('A conexão com o banco de dados não está configurada.');
      const { data, error } = await supabase.rpc('record_inventory_movement', {
        p_inventory_item_id: inventoryItemId,
        p_movement_type: values.movementType,
        p_quantity: Number(values.quantity),
        p_source: values.source,
        p_notes: values.notes,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryKeys.patient(patientId),
      });
    },
  });
}
