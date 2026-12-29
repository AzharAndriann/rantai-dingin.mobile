import { expect, test } from 'bun:test';
import { reportToday, validateReportDate, validateReportPeriod } from '../lib/report-period';

test('report dates reject impossible dates and preserve leap days', () => {
  expect(validateReportDate('2024-02-29')).toBe('2024-02-29');
  for (const value of ['2026-02-29', '2026-04-31', '', '25-12-2026']) {
    expect(() => validateReportDate(value)).toThrow();
  }
});

test('period supports one day but rejects reversed dates', () => {
  const period = { mode: 'period' as const, start: '2026-12-25', end: '2026-12-25' };
  expect(validateReportPeriod(period)).toEqual(period);
  expect(() => validateReportPeriod({ ...period, end: '2026-12-24' })).toThrow();
});

test('today follows the supplied backend timezone across date boundaries', () => {
  const now = new Date('2026-12-24T18:00:00Z');
  expect(reportToday('Asia/Jakarta', now)).toBe('2026-12-25');
  expect(reportToday('America/New_York', now)).toBe('2026-12-24');
  expect(() => reportToday('invalid/timezone', now)).toThrow();
});
