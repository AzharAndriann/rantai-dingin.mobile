import type { ApiListResponse } from '../base';
import { ApiRequestError, apiRequest, checkedListPage } from '../request';
import { axiosClient } from '@/lib/axiosClient';
import type { Batch, StockFilters, StockOption } from './types';

const MAX_ROWS = 10_000;
const STATUSES = ['IN_STORAGE', 'SOLD', 'DISCARDED'];
// The API interprets an exact status token as a status filter, not a text search.
// Use the selected status (or all rows) in that case, then match the text locally.
export const stockServerSearch = (search: string, status: StockFilters['status']) => {
  const text = search.trim();
  return text && !STATUSES.includes(text.toUpperCase()) ? text : status === 'ALL' ? '' : status;
};

async function completeList<T extends { id: string }>(
  path: string,
  signal?: AbortSignal,
  search = '',
): Promise<T[]> {
  const rows = new Map<string, T>();
  let expectedTotal: number | undefined;
  for (let page = 1; ; page += 1) {
    const response = checkedListPage(
      await apiRequest(() =>
        axiosClient.get<ApiListResponse<T>>(path, {
          params: { page, page_size: 100, search: search || undefined },
          signal,
        }),
      ),
      page,
    );
    if (response.meta.total > MAX_ROWS)
      throw new ApiRequestError(
        'Hasil melebihi 10.000 data. Persempit pencarian sebelum menggunakan filter dan pengurutan.',
        422,
      );
    if (expectedTotal !== undefined && response.meta.total !== expectedTotal)
      throw new ApiRequestError(
        'Data berubah saat dimuat. Perbarui untuk mendapatkan hasil lengkap.',
        409,
      );
    expectedTotal = response.meta.total;
    for (const item of response.data) {
      if (!item || typeof item.id !== 'string' || !item.id)
        throw new ApiRequestError('Respons daftar stok tidak sesuai kontrak backend.', 502);
      if (rows.has(item.id))
        throw new ApiRequestError(
          'Urutan data berubah saat dimuat. Perbarui sebelum menggunakan filter.',
          409,
        );
      rows.set(item.id, item);
    }
    if (response.meta.page >= response.meta.total_page) {
      if (rows.size !== expectedTotal)
        throw new ApiRequestError(
          'Daftar belum lengkap. Silakan perbarui sebelum menggunakan filter.',
          409,
        );
      return [...rows.values()];
    }
    if (!response.data.length)
      throw new ApiRequestError('Halaman daftar stok belum lengkap. Silakan perbarui.', 502);
  }
}

export async function getStockSnapshot(
  serverSearch: string,
  signal?: AbortSignal,
): Promise<Batch[]> {
  const rows = await completeList<Batch>('/api/batches', signal, serverSearch);
  for (const item of rows) {
    if (
      !STATUSES.includes(item.status) ||
      typeof item.code !== 'string' ||
      typeof item.fisherman_name !== 'string' ||
      typeof item.species_id !== 'string' ||
      typeof item.room_id !== 'string' ||
      typeof item.species?.name !== 'string' ||
      typeof item.room?.name !== 'string' ||
      !Number.isFinite(item.weight_kg) ||
      typeof item.received_at !== 'string' ||
      !Number.isFinite(Date.parse(item.received_at)) ||
      (item.remaining_hours !== null && !Number.isFinite(item.remaining_hours)) ||
      (item.priority_rank !== null && !Number.isFinite(item.priority_rank))
    )
      throw new ApiRequestError('Respons batch tidak sesuai kontrak backend.', 502);
  }
  return rows;
}

export async function getStockOptions(signal?: AbortSignal) {
  const [rooms, species] = await Promise.all([
    completeList<StockOption>('/api/rooms', signal),
    completeList<StockOption>('/api/batches/species', signal),
  ]);
  if ([...rooms, ...species].some((item) => typeof item.name !== 'string' || !item.name))
    throw new ApiRequestError('Respons pilihan filter tidak sesuai kontrak backend.', 502);
  const byName = (a: StockOption, b: StockOption) =>
    a.name.localeCompare(b.name, 'id-ID') || a.id.localeCompare(b.id);
  return { rooms: rooms.sort(byName), species: species.sort(byName) };
}
