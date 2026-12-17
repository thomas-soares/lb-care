export const careLogKeys = {
  all: ['care-logs'] as const,
  patient: (patientId: string) => [...careLogKeys.all, patientId] as const,
  day: (patientId: string, date: string) =>
    [...careLogKeys.patient(patientId), date] as const,
};
