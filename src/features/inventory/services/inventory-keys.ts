export const inventoryKeys = {
  all: ['inventory'] as const,
  patient: (patientId: string) => [...inventoryKeys.all, patientId] as const,
};
