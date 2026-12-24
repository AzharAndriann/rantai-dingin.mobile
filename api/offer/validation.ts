import { ApiRequestError } from '../../lib/request-error';
import { checkedBuyer } from '../buyer/validation';
import type { OfferDetail, OfferPayload } from './types';
export function checkedOffer(value: unknown, mode: 'list' | 'detail' | 'write'): OfferDetail {
  const item = value as OfferDetail | null;
  if (
    !item ||
    typeof item.id !== 'string' ||
    !item.id ||
    typeof item.batch_id !== 'string' ||
    typeof item.message !== 'string' ||
    !['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED'].includes(item.status) ||
    !Number.isFinite(item.price_per_kg) ||
    (mode === 'detail' &&
      (!item.batch ||
        typeof item.batch.code !== 'string' ||
        !['IN_STORAGE', 'SOLD', 'DISCARDED'].includes(item.batch.status)))
  )
    throw new ApiRequestError('Respons penawaran tidak sesuai kontrak backend.', 502);
  checkedBuyer(item.buyer);
  return item;
}
export function checkedOfferInput(input: OfferPayload): OfferPayload {
  if (
    !input.batch_id ||
    !input.buyer_id ||
    !Number.isSafeInteger(input.price_per_kg) ||
    input.price_per_kg < 1 ||
    input.price_per_kg > 100000000 ||
    !input.message.trim() ||
    input.message.trim().length > 4000
  )
    throw new ApiRequestError(
      'Pilih batch dan pembeli, harga Rp1–100.000.000/kg, serta pesan penawaran.',
      400,
    );
  return { ...input, message: input.message.trim() };
}
