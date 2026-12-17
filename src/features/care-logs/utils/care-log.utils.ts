import type { Tables } from '@/lib/supabase/database.types';

export function getShiftForHour(
  hour: number,
): Tables<'care_schedules'>['shift'] {
  if (hour < 6) return 'Md';
  if (hour < 12) return 'M';
  if (hour < 18) return 'T';
  return 'N';
}

export function getLocalDateTimeValue(date: Date): string {
  const offsetDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60_000,
  );
  return offsetDate.toISOString().slice(0, 16);
}

export function formatShift(shift: Tables<'care_schedules'>['shift']): string {
  const labels: Record<Tables<'care_schedules'>['shift'], string> = {
    M: 'Manhã',
    T: 'Tarde',
    N: 'Noite',
    Md: 'Madrugada',
  };
  return labels[shift];
}
