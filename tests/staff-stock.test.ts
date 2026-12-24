import { afterEach, expect, mock, spyOn, test } from 'bun:test';

// Keep native session storage out of these API contract tests.
mock.module('../lib/auth', () => ({
  useAuth: { getState: () => ({ session: null }) },
  expireSession: () => {},
}));

const { axiosClient } = await import('../lib/axiosClient');
const { getStockSnapshot } = await import('../api/batch/stock');

const batch = (id: string, weight: number) => ({
  id,
  weight_kg: weight,
  status: 'IN_STORAGE',
  code: id,
  fisherman_name: 'Nelayan',
  species_id: 'fish',
  room_id: 'room',
  species: { name: 'Ikan' },
  room: { name: 'Pendingin' },
  received_at: '2026-12-24T00:00:00Z',
  remaining_hours: null,
  priority_rank: null,
});
const page = (number: number, data: ReturnType<typeof batch>[], total = 2) => ({
  data: { data, meta: { page: number, page_size: 1, total, total_page: total } },
});

afterEach(() => mock.restore());

test('staff stock includes every page of active batches', async () => {
  const get = spyOn(axiosClient, 'get')
    .mockResolvedValueOnce(page(1, [batch('a', 10)]))
    .mockResolvedValueOnce(page(2, [batch('b', 25)]));
  const rows = await getStockSnapshot('IN_STORAGE');
  expect(rows.length).toBe(2);
  expect(rows.reduce((sum, row) => sum + row.weight_kg, 0)).toBe(35);
  expect(get.mock.calls.map((call) => call[1]?.params)).toEqual([
    { page: 1, page_size: 100, search: 'IN_STORAGE' },
    { page: 2, page_size: 100, search: 'IN_STORAGE' },
  ]);
  expect(get.mock.calls.every((call) => call[0] === '/api/batches')).toBe(true);
});

test('failure on a later page rejects instead of returning a partial stock total', async () => {
  spyOn(axiosClient, 'get')
    .mockResolvedValueOnce(page(1, [batch('a', 10)]))
    .mockRejectedValueOnce(new Error('Connection lost'));
  await expect(getStockSnapshot('IN_STORAGE')).rejects.toThrow('Connection lost');
});

test('duplicate batches and changing totals reject incomplete stock snapshots', async () => {
  const get = spyOn(axiosClient, 'get')
    .mockResolvedValueOnce(page(1, [batch('a', 10)]))
    .mockResolvedValueOnce(page(2, [batch('a', 10)]));
  await expect(getStockSnapshot('IN_STORAGE')).rejects.toThrow();
  get
    .mockResolvedValueOnce(page(1, [batch('a', 10)]))
    .mockResolvedValueOnce(page(2, [batch('b', 25)], 3));
  await expect(getStockSnapshot('IN_STORAGE')).rejects.toThrow();
});

test('empty stock is a successful empty result', async () => {
  spyOn(axiosClient, 'get').mockResolvedValueOnce(page(1, [], 0));
  expect(await getStockSnapshot('IN_STORAGE')).toEqual([]);
});
