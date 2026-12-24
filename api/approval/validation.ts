import { ApiRequestError } from '../../lib/request-error';
import type { Approval, ApprovalDecisionPayload } from './types';
export function checkedApproval<T extends Approval>(value: T): T {
  if (
    !value ||
    typeof value.id !== 'string' ||
    !value.id ||
    typeof value.action !== 'string' ||
    typeof value.reason !== 'string' ||
    !['PENDING', 'APPROVED', 'REJECTED', 'EXECUTED', 'FAILED'].includes(value.status) ||
    !Number.isFinite(value.impact_rp)
  )
    throw new ApiRequestError('Respons persetujuan tidak sesuai kontrak backend.', 502);
  const detail = value as unknown as {
    batch?: { status?: string; species?: { name?: string }; room?: { name?: string } } | null;
    offer?: { buyer?: { name?: string }; price_per_kg?: number } | null;
  };
  if (
    (value.alternatives != null &&
      (!Array.isArray(value.alternatives) ||
        !value.alternatives.every((item) => typeof item === 'string'))) ||
    (detail.batch != null &&
      (!['IN_STORAGE', 'SOLD', 'DISCARDED'].includes(detail.batch.status ?? '') ||
        typeof detail.batch.species?.name !== 'string' ||
        typeof detail.batch.room?.name !== 'string')) ||
    (detail.offer != null &&
      (typeof detail.offer.buyer?.name !== 'string' || !Number.isFinite(detail.offer.price_per_kg)))
  )
    throw new ApiRequestError('Konteks persetujuan tidak sesuai kontrak backend.', 502);
  return value;
}
export function decisionBody(payload: ApprovalDecisionPayload) {
  if (!['approve', 'reject'].includes(payload.decision))
    throw new ApiRequestError('Keputusan tidak valid.', 400);
  const reason = payload.reason?.trim() ?? '';
  if (payload.decision === 'reject' && (reason.length < 3 || reason.length > 2000))
    throw new ApiRequestError('Alasan penolakan harus 3–2000 karakter.', 400);
  return payload.decision === 'reject' ? { reason } : {};
}
