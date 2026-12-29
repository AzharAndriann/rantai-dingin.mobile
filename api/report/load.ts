import { ApiRequestError } from '../../lib/request-error';
import type { ReportPeriod } from '../../lib/report-period';
import { checkedReport, reportsPath, sumReports } from './validation';
import type { ReportResult, ReportRow } from './types';

export async function loadReport(
  period: ReportPeriod | null,
  request: (path: string) => Promise<unknown>,
): Promise<ReportResult> {
  const fetchPage = async (page: number) =>
    checkedReport(await request(reportsPath(period, page)), page);
  const first = await fetchPage(1);
  if (period?.mode === 'daily' && first.rows[0]?.date && first.rows[0].date !== period.date)
    throw new ApiRequestError('Tanggal laporan tidak sesuai permintaan. Silakan muat ulang.', 502);
  if (period?.mode === 'period') {
    const validateBounds = (items: ReportRow[]) => {
      for (const item of items) {
        if (item.date && (item.date < period.start || item.date > period.end))
          throw new ApiRequestError(
            'Tanggal rincian di luar periode yang dipilih. Silakan muat ulang.',
            502,
          );
      }
    };
    validateBounds(first.rows);
  }
  const rows: ReportRow[] = [];
  const dates = new Set<string>();
  const addRows = (items: ReportRow[]) => {
    for (const row of items) {
      if (row.date && dates.has(row.date))
        throw new ApiRequestError('Tanggal laporan berulang. Silakan muat ulang.', 502);
      if (row.date) dates.add(row.date);
      rows.push(row);
    }
  };
  addRows(first.rows);
  let last = first;
  while (period?.mode === 'period' && last.nextPage !== null) {
    if ((first.total ?? 0) > 10000)
      throw new ApiRequestError('Periode terlalu panjang. Pilih periode yang lebih singkat.', 409);
    last = await fetchPage(last.nextPage);
    if (last.total !== first.total || last.timezone !== first.timezone)
      throw new ApiRequestError('Data laporan berubah saat dimuat. Silakan muat ulang.', 409);
    for (const item of last.rows) {
      if (item.date && (item.date < period.start || item.date > period.end))
        throw new ApiRequestError(
          'Tanggal rincian di luar periode yang dipilih. Silakan muat ulang.',
          502,
        );
    }
    addRows(last.rows);
  }
  const summary =
    first.nextPage !== null && period?.mode === 'period' ? sumReports(rows) : first.summary;
  return {
    timezone: first.timezone,
    note: first.note,
    rows: rows.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')),
    summary,
    hasMore: last.hasMore,
    empty: Object.values(summary).every((value) => value === 0),
  };
}
