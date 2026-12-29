import { ApiRequestError } from '../../lib/request-error';
import {
  reportToday,
  validateReportDate,
  validateReportPeriod,
  type ReportPeriod,
} from '../../lib/report-period';
import { REPORT_METRICS, type ReportResult, type ReportRow, type ReportSummary } from './types';

// Daily and period field names verified against backend responses supplied by the user.
const fields = {
  stockInKg: ['received_kg_today', 'received_kg', 'stock_in_kg', 'incoming_kg'],
  soldKg: ['sold_kg_today', 'sold_kg', 'sales_kg'],
  revenueRp: ['revenue_rp_today', 'revenue_rp', 'revenue_idr'],
  discardedKg: ['discarded_kg_today', 'discarded_kg', 'stock_discarded_kg'],
  temperatureEvents: ['temperature_incidents_today', 'temperature_events', 'temperature_incidents'],
} as const;

function invalid(): never {
  throw new ApiRequestError(
    'Respons laporan tidak sesuai format yang didukung. Coba muat ulang.',
    502,
  );
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
  return value as Record<string, unknown>;
}
function summary(value: unknown): ReportSummary {
  const source = record(value);
  return Object.fromEntries(
    REPORT_METRICS.map(({ key }) => {
      const name = fields[key].find((field) => source[field] !== undefined);
      const value = name ? source[name] : null;
      if (value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0))
        invalid();
      if (key === 'temperatureEvents' && value !== null && !Number.isSafeInteger(value)) invalid();
      return [key, value];
    }),
  ) as ReportSummary;
}
function row(value: unknown): ReportRow {
  const source = record(value);
  let date: string | null = null;
  if (source.date != null) {
    if (typeof source.date !== 'string') invalid();
    try {
      date = validateReportDate(source.date);
    } catch {
      invalid();
    }
  }
  return { date, summary: summary(source.summary ?? source) };
}
export function sumReports(rows: ReportRow[]): ReportSummary {
  return Object.fromEntries(
    REPORT_METRICS.map(({ key }) => {
      const values = rows.map((row) => row.summary[key]);
      return [
        key,
        values.some((value) => value === null)
          ? null
          : values.reduce<number>((sum, value) => sum + value!, 0),
      ];
    }),
  ) as ReportSummary;
}
export function reportsPath(period: ReportPeriod | null, page = 1): string {
  if (!period) return '/api/reports/daily';
  const valid = validateReportPeriod(period);
  if (valid.mode === 'daily')
    return `/api/reports/daily?${new URLSearchParams({ date: valid.date })}`;
  return `/api/reports?${new URLSearchParams({ from: valid.start, to: valid.end, page: String(page), page_size: '100' })}`;
}

export function checkedReport(
  value: unknown,
  requestedPage = 1,
): ReportResult & { nextPage: number | null; total: number | null } {
  const source = record(value);
  let timezone: string | null = null;
  if (source.timezone != null) {
    if (typeof source.timezone !== 'string' || !source.timezone.trim()) invalid();
    try {
      reportToday(source.timezone);
      timezone = source.timezone;
    } catch {
      invalid();
    }
  }
  const list = source.daily ?? source.data ?? source.reports;
  const isList = Array.isArray(list);
  if (list !== undefined && !isList) invalid();
  const rows = isList ? list.map(row) : [row(source)];
  const totals = source.totals ?? source.summary;
  const result = totals != null ? summary(totals) : sumReports(rows);
  // An unknown response is never silently represented as an empty period.
  if (!isList && Object.values(result).every((value) => value === null)) invalid();
  let nextPage: number | null = null;
  let total: number | null = null;
  if (source.meta != null) {
    const meta = record(source.meta);
    const { page, page_size, total_page } = meta;
    if (
      !isList ||
      page !== requestedPage ||
      !Number.isSafeInteger(page_size) ||
      (page_size as number) < 1 ||
      !Number.isSafeInteger(meta.total) ||
      (meta.total as number) < 0 ||
      !Number.isSafeInteger(total_page) ||
      total_page !== Math.ceil((meta.total as number) / (page_size as number)) ||
      rows.length !==
        Math.max(
          0,
          Math.min(
            page_size as number,
            (meta.total as number) - (requestedPage - 1) * (page_size as number),
          ),
        )
    )
      invalid();
    total = meta.total as number;
    nextPage = requestedPage < (total_page as number) ? requestedPage + 1 : null;
  }
  if (source.has_more != null && typeof source.has_more !== 'boolean') invalid();
  return {
    timezone,
    rows,
    summary: result,
    empty: Object.values(result).every((value) => value === 0),
    hasMore: source.has_more === true || nextPage !== null,
    note: typeof source.note === 'string' ? source.note : null,
    nextPage,
    total,
  };
}
