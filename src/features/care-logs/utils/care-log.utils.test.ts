import { describe, expect, it } from 'vitest';
import {
  formatShift,
  getLocalDateTimeValue,
  getShiftForHour,
} from './care-log.utils';

describe('care log utilities', () => {
  it('assigns the day to the correct care shift', () => {
    expect(getShiftForHour(5)).toBe('Md');
    expect(getShiftForHour(6)).toBe('M');
    expect(getShiftForHour(12)).toBe('T');
    expect(getShiftForHour(18)).toBe('N');
  });

  it('shows localized shift labels', () => {
    expect(formatShift('Md')).toBe('Madrugada');
  });

  it('formats local time for a datetime-local input', () => {
    expect(getLocalDateTimeValue(new Date('2026-12-17T08:30:00.000Z'))).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
    );
  });
});
