export const observationKeys = {
  all: ['observations'] as const,
  patient: (patientId: string) => [...observationKeys.all, patientId] as const,
};
