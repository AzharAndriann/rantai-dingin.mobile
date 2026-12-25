import { validateReportDate } from './report-period';

export function monthDays(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return [
    ...Array<string | null>(offset).fill(null),
    ...Array.from(
      { length: count },
      (_, index) =>
        `${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`,
    ),
  ];
}

export function calendarMonth(value: string, fallback: string): { year: number; month: number } {
  let date: string;
  try {
    date = validateReportDate(value);
  } catch {
    date = validateReportDate(fallback);
  }
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) };
}

export function shiftCalendarMonth(year: number, month: number, offset: number) {
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}
