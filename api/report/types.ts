export const REPORT_METRICS = [
  { key: 'stockInKg', label: 'Stok masuk', unit: 'kg' },
  { key: 'soldKg', label: 'Penjualan', unit: 'kg' },
  { key: 'revenueRp', label: 'Pendapatan', unit: 'rupiah' },
  { key: 'discardedKg', label: 'Stok dibuang', unit: 'kg' },
  { key: 'temperatureEvents', label: 'Kejadian suhu', unit: 'kejadian' },
] as const;

export type ReportMetric = (typeof REPORT_METRICS)[number]['key'];
export type ReportSummary = Record<ReportMetric, number | null>;
export interface ReportRow {
  date: string | null;
  summary: ReportSummary;
}
export interface ReportResult {
  timezone: string | null;
  rows: ReportRow[];
  summary: ReportSummary;
  empty: boolean;
  hasMore: boolean;
  note: string | null;
}
