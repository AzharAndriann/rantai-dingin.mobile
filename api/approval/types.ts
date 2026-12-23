import type { ApiQuery } from '../base';

export const APPROVAL_STATUS_LABELS = {
  PENDING: 'Menunggu',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
  EXECUTED: 'Dieksekusi',
  FAILED: 'Gagal',
} as const;
export type ApprovalStatus = keyof typeof APPROVAL_STATUS_LABELS;
export type ApprovalQuery = ApiQuery;

export interface ApprovalDecisionPayload {
  decision: 'approve' | 'reject';
  reason?: string;
}

export interface Approval {
  id: string;
  coop_id: string;
  tool_name: string;
  action: string;
  reason: string;
  impact_rp: number;
  alternatives: string[] | null;
  status: ApprovalStatus;
  urgency: number;
  batch_id: string | null;
  rejection_reason: string | null;
  result: unknown;
  created_at: string;
  escalated_at: string | null;
  decided_at: string | null;
  decided_by_id: string | null;
  executed_at: string | null;
  execution_lease_until: string | null;
  recovered_at: string | null;
  recovery_reason: string | null;
}

export interface ApprovalDetail extends Approval {
  proposed_params: Record<string, unknown>;
  final_params: Record<string, unknown> | null;
  decided_by: { id: string; name: string; role: 'MANAGER' | 'STAFF' } | null;
  batch: {
    id: string;
    code: string;
    status: 'IN_STORAGE' | 'SOLD' | 'DISCARDED';
    fisherman_name: string;
    weight_kg: number;
    remaining_hours: number | null;
    species: { id: string; name: string };
    room: { id: string; name: string };
  } | null;
  offer: {
    id: string;
    status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED';
    price_per_kg: number;
    message: string;
    buyer: { id: string; name: string; contact: string; channel: string };
    email_delivery?: {
      id: string;
      status: 'QUEUED' | 'SENDING' | 'ACCEPTED' | 'FAILED' | 'REVIEW_REQUIRED' | 'CANCELLED';
      error: string | null;
    } | null;
  } | null;
}
