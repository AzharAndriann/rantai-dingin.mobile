export type PushTestStatus =
  | 'recorded'
  | 'scheduled'
  | 'sending'
  | 'not_configured'
  | 'no_devices'
  | 'sent'
  | 'partial'
  | 'failed'
  | 'unknown'
  | 'cancelled';
export interface PushTestJob {
  id: string;
  status: PushTestStatus;
  scheduled_for: string;
  server_time: string;
}
export interface SchedulePushTest {
  device_id: string;
  idempotency_key: string;
}
