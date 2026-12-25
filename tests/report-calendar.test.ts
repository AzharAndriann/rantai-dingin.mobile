import { expect, test } from 'bun:test';
import { calendarMonth, monthDays, shiftCalendarMonth } from '../lib/report-calendar';

test('calendar uses calendar dates without timezone shifts', () => {
  const february = monthDays(2024, 2);
  expect(february.filter(Boolean)).toHaveLength(29);
  expect(february[0]).toBeNull();
  expect(february[3]).toBe('2024-02-01');
  expect(february.at(-1)).toBe('2024-02-29');
  expect(shiftCalendarMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  expect(calendarMonth('', '2026-12-25')).toEqual({ year: 2026, month: 12 });
});
