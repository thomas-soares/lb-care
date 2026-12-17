export const clinicalEventKeys = {
  all: ['clinical-events'] as const,
  patient: (patientId: string) =>
    [...clinicalEventKeys.all, patientId] as const,
  list: (patientId: string, eventType: string) =>
    [...clinicalEventKeys.patient(patientId), eventType] as const,
};
