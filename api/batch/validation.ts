import { ApiRequestError } from '../../lib/request-error';
import type { Batch, BatchPhoto } from './types';
export function checkedBatchDetail(value: unknown): Batch {
  const item = value as Batch | null;
  if (
    !item ||
    typeof item.id !== 'string' ||
    !item.id ||
    typeof item.code !== 'string' ||
    typeof item.fisherman_name !== 'string' ||
    !Number.isFinite(item.weight_kg) ||
    !['IN_STORAGE', 'SOLD', 'DISCARDED'].includes(item.status) ||
    typeof item.species?.name !== 'string' ||
    typeof item.room?.name !== 'string' ||
    !['GREEN', 'YELLOW', 'RED'].includes(item.room.status) ||
    !Number.isFinite(item.room.ideal_temp_c) ||
    !Number.isFinite(item.room.max_temp_c) ||
    !['HIGH', 'MEDIUM', 'LOW'].includes(item.confidence) ||
    (item.remaining_hours !== null && !Number.isFinite(item.remaining_hours))
  )
    throw new ApiRequestError('Respons detail batch tidak sesuai kontrak backend.', 502);
  return item;
}
export function checkedBatchPhoto(value: unknown): BatchPhoto & { photo_url: string } {
  const item = value as BatchPhoto | null;
  if (
    !item ||
    typeof item.photo_key !== 'string' ||
    typeof item.photo_url !== 'string' ||
    !/^https?:\/\//.test(item.photo_url)
  )
    throw new ApiRequestError('URL foto tidak tersedia. Coba muat ulang foto.', 502);
  return item as BatchPhoto & { photo_url: string };
}
