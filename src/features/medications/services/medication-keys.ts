export const medicationKeys = {
  all: ['medications'] as const,
  patient: (patientId: string) => [...medicationKeys.all, patientId] as const,
};
