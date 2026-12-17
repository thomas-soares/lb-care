export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

type Timestamped = { id: string; created_at: string };

export interface Database {
  public: {
    Tables: {
      caregivers: Table<Timestamped & { full_name: string }>;
      patients: Table<
        Timestamped & {
          name: string;
          birth_date: string | null;
          is_melhor_em_casa: boolean;
          melhor_em_casa_start_date: string | null;
          melhor_em_casa_notes: string;
          notes: string;
          daily_water_goal_ml: number | null;
          updated_at: string;
        }
      >;
      caregiver_patients: Table<
        Timestamped & {
          caregiver_id: string;
          patient_id: string;
          role: 'owner' | 'caregiver';
          active: boolean;
        }
      >;
      medications: Table<
        Timestamped & {
          patient_id: string;
          name: string;
          dosage: string;
          unit: string;
          prescribing_doctor: string;
          instructions: string;
          active: boolean;
          updated_at: string;
        }
      >;
      care_schedules: Table<
        Timestamped & {
          patient_id: string;
          category:
            'medication' | 'enteral_diet' | 'water' | 'diaper' | 'dressing';
          medication_id: string | null;
          title: string;
          target_volume_ml: number | null;
          shift: 'M' | 'T' | 'N' | 'Md';
          target_time: string | null;
          active: boolean;
          updated_at: string;
        }
      >;
      care_logs: Table<
        Timestamped & {
          patient_id: string;
          schedule_id: string | null;
          category:
            'medication' | 'enteral_diet' | 'water' | 'diaper' | 'dressing';
          medication_id: string | null;
          shift: 'M' | 'T' | 'N' | 'Md';
          performed_at: string;
          performed_by_id: string | null;
          performed_by_name: string;
          status: 'done' | 'delayed' | 'skipped' | 'refused';
          notes: string;
          volume_ml: number | null;
          infusion_type: 'bolus' | 'gravity' | 'pump' | null;
          flush_water_ml: number | null;
          diaper_type: 'urine' | 'bowel' | 'both' | 'clean' | null;
          aspect: string;
          location: string;
          dressing_type: string;
          wound_aspect: string;
        }
      >;
      daily_observations: Table<
        Timestamped & {
          patient_id: string;
          date: string;
          shift: 'M' | 'T' | 'N' | 'Md' | null;
          mood: string;
          lucidity: string;
          notes: string;
          recorded_by_id: string | null;
        }
      >;
      inventory_items: Table<
        Timestamped & {
          patient_id: string;
          item_type: 'medication' | 'diaper';
          medication_id: string | null;
          name: string;
          unit: string;
          current_quantity: number;
          min_alert_quantity: number;
          updated_at: string;
        }
      >;
      inventory_movements: Table<
        Timestamped & {
          inventory_item_id: string;
          movement_type: 'in' | 'out' | 'adjustment';
          quantity: number;
          source: 'purchased' | 'sus_pickup' | 'care_log_usage' | 'manual';
          occurred_at: string;
          notes: string;
          recorded_by_id: string | null;
        }
      >;
      clinical_events: Table<
        Timestamped & {
          patient_id: string;
          event_type: 'home_visit' | 'consultation' | 'exam';
          program_tag: string | null;
          title: string;
          professional_name: string;
          specialty: string;
          location: string;
          occurred_at: string;
          status: 'scheduled' | 'completed' | 'canceled';
          summary_notes: string;
          updated_at: string;
        }
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      create_patient_for_current_caregiver: {
        Args: {
          patient_name: string;
          patient_birth_date?: string | null;
          patient_is_melhor_em_casa?: boolean;
          patient_melhor_em_casa_start_date?: string | null;
          patient_melhor_em_casa_notes?: string;
          patient_daily_water_goal_ml?: number | null;
          patient_notes?: string;
        };
        Returns: string;
      };
      create_inventory_item: {
        Args: {
          p_patient_id: string;
          p_item_type: 'medication' | 'diaper';
          p_medication_id: string | null;
          p_name: string;
          p_unit: string;
          p_initial_quantity: number;
          p_min_alert_quantity: number;
          p_source: 'purchased' | 'sus_pickup' | 'manual';
        };
        Returns: string;
      };
      record_inventory_movement: {
        Args: {
          p_inventory_item_id: string;
          p_movement_type: 'in' | 'out' | 'adjustment';
          p_quantity: number;
          p_source: 'purchased' | 'sus_pickup' | 'care_log_usage' | 'manual';
          p_notes?: string;
        };
        Returns: string;
      };
      record_care_log: {
        Args: {
          p_log: Json;
          p_inventory_item_id?: string | null;
          p_consumed_quantity?: number | null;
        };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
