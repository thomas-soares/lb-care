import { describe, expect, it } from 'vitest';
import { careLogKeys } from './care-log-keys';

describe('careLogKeys', () => {
  it('builds hierarchical keys for all logs, a patient, and a day', () => {
    expect(careLogKeys.all).toEqual(['care-logs']);
    expect(careLogKeys.patient('patient-1')).toEqual([
      'care-logs',
      'patient-1',
    ]);
    expect(careLogKeys.day('patient-1', '2026-12-17')).toEqual([
      'care-logs',
      'patient-1',
      '2026-12-17',
    ]);
  });
});
