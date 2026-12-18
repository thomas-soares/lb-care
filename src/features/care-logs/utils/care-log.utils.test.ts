import { describe, expect, it } from 'vitest';
import {
  formatShift,
  getLocalDateTimeValue,
  getShiftForHour,
} from './care-log.utils';

describe('care log utilities', () => {
  it('assigns the day to the correct care shift', () => {
    expect(getShiftForHour(0)).toBe('Md');
    expect(getShiftForHour(5)).toBe('Md');
    expect(getShiftForHour(6)).toBe('M');
    expect(getShiftForHour(11)).toBe('M');
    expect(getShiftForHour(12)).toBe('T');
    expect(getShiftForHour(17)).toBe('T');
    expect(getShiftForHour(18)).toBe('N');
    expect(getShiftForHour(23)).toBe('N');
  });

  it.each([
    ['M', 'Manhã'],
    ['T', 'Tarde'],
    ['N', 'Noite'],
    ['Md', 'Madrugada'],
  ] as const)('formats the %s shift label', (shift, label) => {
    expect(formatShift(shift)).toBe(label);
  });

  it('formats local time for a datetime-local input', () => {
    expect(getLocalDateTimeValue(new Date('2026-12-17T08:30:00.000Z'))).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
    );
  });

  it('pads local date and time parts to the datetime-local format', () => {
    const value = getLocalDateTimeValue(new Date(2026, 0, 2, 3, 4));

    expect(value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
