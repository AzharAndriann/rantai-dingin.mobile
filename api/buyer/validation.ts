import { ApiRequestError } from '../../lib/request-error';
import type { Buyer, BuyerPayload } from './types';
export function checkedBuyer(value: unknown): Buyer {
  const item = value as Buyer | null;
  if (
    !item ||
    typeof item.id !== 'string' ||
    !item.id ||
    typeof item.name !== 'string' ||
    typeof item.contact !== 'string' ||
    typeof item.channel !== 'string' ||
    !Array.isArray(item.interested_species) ||
    !item.interested_species.every((id) => typeof id === 'string') ||
    (item.offered_price_per_kg !== null && !Number.isFinite(item.offered_price_per_kg))
  )
    throw new ApiRequestError('Respons pembeli tidak sesuai kontrak backend.', 502);
  return item;
}
export function checkedBuyerInput(input: BuyerPayload): BuyerPayload {
  if (
    !input.name.trim() ||
    input.name.trim().length > 120 ||
    input.contact.trim().length < 3 ||
    input.contact.trim().length > 254 ||
    !['email', 'whatsapp'].includes(input.channel) ||
    (input.channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.contact.trim())) ||
    input.interested_species.length > 100 ||
    input.interested_species.some((id) => !id.trim()) ||
    new Set(input.interested_species).size !== input.interested_species.length ||
    (input.offered_price_per_kg !== null &&
      (!Number.isSafeInteger(input.offered_price_per_kg) ||
        input.offered_price_per_kg <= 0 ||
        input.offered_price_per_kg > 100000000))
  )
    throw new ApiRequestError(
      'Periksa nama, kontak, ID jenis ikan yang unik, dan harga pembeli.',
      400,
    );
  return { ...input, name: input.name.trim(), contact: input.contact.trim() };
}
