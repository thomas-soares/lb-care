-- The RLS policies scope every row to its linked caregiver. These grants let
-- the authenticated PostgREST role reach only the operations the app uses.
GRANT SELECT, UPDATE ON TABLE public.caregivers, public.patients TO authenticated;

GRANT SELECT ON TABLE
  public.caregiver_patients,
  public.care_logs,
  public.inventory_items,
  public.inventory_movements
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.medications,
  public.care_schedules,
  public.daily_observations,
  public.clinical_events
TO authenticated;
