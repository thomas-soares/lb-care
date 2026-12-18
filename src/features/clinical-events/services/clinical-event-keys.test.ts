import { describe, expect, it } from 'vitest';
import { clinicalEventKeys } from './clinical-event-keys';

describe('clinicalEventKeys', () => {
  it('builds hierarchical keys for all events, a patient, and an event type', () => {
    expect(clinicalEventKeys.all).toEqual(['clinical-events']);
    expect(clinicalEventKeys.patient('patient-1')).toEqual([
      'clinical-events',
      'patient-1',
    ]);
    expect(clinicalEventKeys.list('patient-1', 'exam')).toEqual([
      'clinical-events',
      'patient-1',
      'exam',
    ]);
  });
});
