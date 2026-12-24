import { ApiRequestError } from '../../lib/request-error';
import type { EmailDelivery } from './types';
export function checkedDelivery(value: unknown): EmailDelivery {
  const item = value as EmailDelivery | null;
  if (
    !item ||
    typeof item.id !== 'string' ||
    !item.id ||
    typeof item.subject !== 'string' ||
    typeof item.recipient !== 'string' ||
    typeof item.offer_id !== 'string' ||
    typeof item.approval_id !== 'string' ||
    !['QUEUED', 'SENDING', 'ACCEPTED', 'FAILED', 'REVIEW_REQUIRED', 'CANCELLED'].includes(
      item.status,
    ) ||
    !Number.isSafeInteger(item.attempts) ||
    item.attempts < 0 ||
    typeof item.uncertain !== 'boolean'
  )
    throw new ApiRequestError('Respons pengiriman email tidak sesuai kontrak backend.', 502);
  return item;
}
export function canRetryDelivery(item: EmailDelivery, checkedAt: number): boolean {
  return (
    !item.uncertain &&
    item.status === 'FAILED' &&
    item.attempts < 5 &&
    (!item.first_attempt_at || checkedAt - Date.parse(item.first_attempt_at) < 23 * 60 * 60 * 1000)
  );
}
