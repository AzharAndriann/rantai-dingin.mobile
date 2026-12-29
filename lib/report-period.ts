export type ReportPeriod =
  { mode: 'daily'; date: string } | { mode: 'period'; start: string; end: string };

export function validateReportDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Gunakan format tanggal YYYY-MM-DD.');
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
    throw new Error('Tanggal tidak valid.');
  return value;
}

export function validateReportPeriod(period: ReportPeriod): ReportPeriod {
  if (period.mode === 'daily') return { ...period, date: validateReportDate(period.date) };
  const start = validateReportDate(period.start);
  const end = validateReportDate(period.end);
  if (start > end) throw new Error('Tanggal mulai harus sebelum atau sama dengan tanggal selesai.');
  return { mode: 'period', start, end };
}

// Calendar dates stay as dates; UTC conversion would shift the backend's reporting boundaries.
export function reportToday(timezone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((entry) => entry.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
