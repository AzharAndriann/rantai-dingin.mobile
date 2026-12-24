export type DeliveryStatus =
  'QUEUED' | 'SENDING' | 'ACCEPTED' | 'FAILED' | 'REVIEW_REQUIRED' | 'CANCELLED';
export interface EmailDelivery {
  id: string;
  offer_id: string;
  approval_id: string;
  recipient: string;
  from_address: string;
  reply_to: string;
  subject: string;
  status: DeliveryStatus;
  attempts: number;
  uncertain: boolean;
  next_attempt_at: string;
  first_attempt_at: string | null;
  provider_message_id: string | null;
  error: string | null;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
}
