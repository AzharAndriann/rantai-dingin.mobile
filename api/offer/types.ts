import type { Batch } from '../batch/types';
import type { Buyer } from '../buyer/types';
import type { EmailDelivery } from '../delivery/types';
export interface Offer {
  id: string;
  batch_id: string;
  buyer_id: string;
  price_per_kg: number;
  message: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED';
  created_at: string;
  sent_at: string | null;
  buyer: Buyer;
  email_delivery?: EmailDelivery | null;
}
export interface OfferDetail extends Offer {
  batch: Batch;
}
export interface OfferPayload {
  batch_id: string;
  buyer_id: string;
  price_per_kg: number;
  message: string;
}
