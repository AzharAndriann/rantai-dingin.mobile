import { resourcePage } from './resource';
import { ApiRequestError } from './request';
export async function loadAllOptions<T extends { id: string }>(
  path: string,
  signal: AbortSignal,
  search?: string,
): Promise<T[]> {
  const items = new Map<string, T>();
  let expected: number | undefined;
  for (let page = 1; ; page++) {
    const result = await resourcePage<T>(path, { page, page_size: 100, search }, signal);
    if (result.meta.total > 10000 || (expected !== undefined && result.meta.total !== expected))
      throw new ApiRequestError(
        'Data pilihan terlalu banyak atau berubah saat dimuat. Perbarui untuk melanjutkan.',
        409,
      );
    expected = result.meta.total;
    for (const item of result.data) {
      if (!item || typeof item.id !== 'string' || items.has(item.id))
        throw new ApiRequestError('Data pilihan belum lengkap. Perbarui untuk melanjutkan.', 409);
      items.set(item.id, item);
    }
    if (page >= result.meta.total_page) {
      if (items.size !== expected) throw new ApiRequestError('Data pilihan belum lengkap.', 409);
      return [...items.values()];
    }
    if (!result.data.length) throw new ApiRequestError('Halaman pilihan belum lengkap.', 502);
  }
}
