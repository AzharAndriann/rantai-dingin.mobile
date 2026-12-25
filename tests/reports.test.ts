import { expect, test } from 'bun:test';
import { checkedReport, reportsPath } from '../api/report/validation';
import { loadReport } from '../api/report/load';

const summary = {
  stock_in_kg: 100,
  sold_kg: 25,
  revenue_rp: 750000,
  discarded_kg: 2,
  temperature_events: 3,
};
const daily = { date: '2026-12-25', timezone: 'Asia/Jakarta', summary };
const period = { mode: 'period' as const, start: '2026-12-24', end: '2026-12-25' };

test('loads actual period totals and daily breakdown without counting current inventory', async () => {
  const empty = {
    received_batches: 0,
    received_kg: 0,
    sold_batches: 0,
    sold_kg: 0,
    revenue_rp: 0,
    discarded_batches: 0,
    discarded_kg: 0,
    temperature_incidents: 0,
  };
  const totals = { ...empty, received_batches: 1, received_kg: 10000 };
  const response = {
    from: '2026-12-22',
    to: '2026-12-25',
    timezone: 'Asia/Jakarta',
    totals,
    daily: [22, 23, 24, 25].map((day) => ({
      ...(day === 22 ? totals : empty),
      date: `2026-12-${day}`,
    })),
    current_inventory: { stock_kg: 10105, active_batches: 3 },
    note: 'Tanggal stok keluar menggunakan sold_at/discarded_at.',
  };
  let requests = 0;
  const result = await loadReport({ ...period, start: '2026-12-22' }, async () => {
    requests++;
    return response;
  });
  expect(requests).toBe(1);
  expect(result.summary).toEqual({
    stockInKg: 10000,
    soldKg: 0,
    revenueRp: 0,
    discardedKg: 0,
    temperatureEvents: 0,
  });
  expect(result.rows).toHaveLength(4);
  expect(result.rows[0]?.summary.stockInKg).toBe(10000);
  expect(result.rows[1]?.summary.stockInKg).toBe(0);
  expect(result.empty).toBe(false);
  expect(result.hasMore).toBe(false);
  expect(result.timezone).toBe('Asia/Jakarta');
  expect(result.note).toBe(response.note);
  // The backend totals are authoritative even when the breakdown is a subset.
  expect(checkedReport({ ...response, daily: [] }).summary.stockInKg).toBe(10000);
  expect(checkedReport({ ...response, totals: empty, daily: [] }).empty).toBe(true);
});

test('accepts the actual daily response and separates current stock from received stock', () => {
  const response = {
    date: '2026-12-25',
    timezone: 'Asia/Jakarta',
    active_batches: 3,
    stock_kg: 10105,
    sold_kg_today: 0,
    revenue_rp_today: 0,
    pending_approvals: 0,
    rooms: [{ id: 'demo-room', name: 'Cold Storage A', status: 'GREEN' }],
    received_kg_today: 0,
    discarded_kg_today: 0,
    temperature_incidents_today: 0,
  };
  const result = checkedReport(response);
  expect(result.summary).toEqual({
    stockInKg: 0,
    soldKg: 0,
    revenueRp: 0,
    discardedKg: 0,
    temperatureEvents: 0,
  });
  expect(result.timezone).toBe('Asia/Jakarta');
  expect(result.rows[0]?.date).toBe('2026-12-25');
  expect(result.empty).toBe(true);
  const activity = checkedReport({
    ...response,
    received_kg_today: 100,
    sold_kg_today: 25,
    revenue_rp_today: 750000,
    discarded_kg_today: 2,
    temperature_incidents_today: 3,
  });
  expect(activity.summary).toEqual({
    stockInKg: 100,
    soldKg: 25,
    revenueRp: 750000,
    discardedKg: 2,
    temperatureEvents: 3,
  });
  expect(activity.empty).toBe(false);
});

test('daily starts with backend default date; explicit dates remain calendar dates', () => {
  expect(reportsPath(null)).toBe('/api/reports/daily');
  expect(reportsPath({ mode: 'daily', date: '2026-12-25' })).toBe(
    '/api/reports/daily?date=2026-12-25',
  );
  const url = new URL(reportsPath(period), 'https://example.test');
  expect(url.pathname).toBe('/api/reports');
  expect(url.searchParams.get('from')).toBe(period.start);
  expect(url.searchParams.get('to')).toBe(period.end);
  expect(() => reportsPath({ ...period, end: '2026-12-01' })).toThrow();
});

test('maps all metrics, preserves backend timezone and does not invent missing values', () => {
  const result = checkedReport(daily);
  expect(result.timezone).toBe('Asia/Jakarta');
  expect(result.summary).toEqual({
    stockInKg: 100,
    soldKg: 25,
    revenueRp: 750000,
    discardedKg: 2,
    temperatureEvents: 3,
  });
  const partial = checkedReport({ ...daily, summary: { stock_in_kg: 0 } });
  expect(partial.summary.stockInKg).toBe(0);
  expect(partial.summary.revenueRp).toBeNull();
  expect(partial.empty).toBe(false);
});

test('supports empty lists and zero activity without treating unknown payloads as empty', () => {
  expect(checkedReport({ timezone: 'Asia/Jakarta', data: [] }).empty).toBe(true);
  expect(
    checkedReport({
      ...daily,
      summary: Object.fromEntries(Object.keys(summary).map((key) => [key, 0])),
    }).empty,
  ).toBe(true);
  expect(() => checkedReport({ timezone: 'Asia/Jakarta' })).toThrow();
  expect(() => checkedReport({ ...daily, timezone: 'invalid/timezone' })).toThrow();
  expect(() => checkedReport({ ...daily, summary: { ...summary, sold_kg: -1 } })).toThrow();
  expect(() =>
    checkedReport({ ...daily, summary: { ...summary, temperature_events: 1.5 } }),
  ).toThrow();
});

test('loads and aggregates all report pages in date order', async () => {
  const paths: string[] = [];
  const result = await loadReport(period, async (path) => {
    paths.push(path);
    const page = Number(new URL(path, 'https://example.test').searchParams.get('page'));
    return {
      timezone: daily.timezone,
      data: [{ date: page === 1 ? '2026-12-25' : '2026-12-24', summary }],
      meta: { page, page_size: 1, total: 2, total_page: 2 },
    };
  });
  expect(paths).toHaveLength(2);
  expect(result.rows.map((row) => row.date)).toEqual(['2026-12-24', '2026-12-25']);
  expect(result.summary.revenueRp).toBe(1500000);
  expect(result.summary.stockInKg).toBe(200);
  expect(result.hasMore).toBe(false);
});

test('rejects duplicate dates or changing timezone while loading pages', async () => {
  for (const change of ['date', 'timezone']) {
    await expect(
      loadReport(period, async (path) => {
        const page = Number(new URL(path, 'https://example.test').searchParams.get('page'));
        return {
          timezone: page === 2 && change === 'timezone' ? 'UTC' : 'Asia/Jakarta',
          data: [{ date: change === 'date' ? daily.date : `2026-12-${23 + page}`, summary }],
          meta: { page, page_size: 1, total: 2, total_page: 2 },
        };
      }),
    ).rejects.toThrow();
  }
});

test('preserves truncation when backend cannot provide another page', async () => {
  const result = await loadReport(period, async () => ({
    timezone: daily.timezone,
    data: [daily],
    has_more: true,
  }));
  expect(result.hasMore).toBe(true);
  expect(result.rows).toHaveLength(1);
});

test('partial metrics remain unavailable across pages', async () => {
  const result = await loadReport(period, async (path) => {
    const page = Number(new URL(path, 'https://example.test').searchParams.get('page'));
    return {
      timezone: daily.timezone,
      data: [{ date: `2026-12-${23 + page}`, summary: page === 1 ? summary : { stock_in_kg: 10 } }],
      meta: { page, page_size: 1, total: 2, total_page: 2 },
    };
  });
  expect(result.summary.stockInKg).toBe(110);
  expect(result.summary.revenueRp).toBeNull();
});

test('rejects report dates outside the requested calendar range', async () => {
  await expect(
    loadReport({ mode: 'daily', date: '2026-12-24' }, async () => daily),
  ).rejects.toThrow('Tanggal laporan');
  await expect(
    loadReport(period, async () => ({
      timezone: 'Asia/Jakarta',
      totals: summary,
      daily: [{ date: '2026-12-26', ...summary }],
    })),
  ).rejects.toThrow('di luar periode');
});
