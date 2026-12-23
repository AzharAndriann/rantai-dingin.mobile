import type { ApiQuery } from '../base';

export const ACTOR_LABELS = { AGENT: 'Agen', USER: 'Pengguna', SYSTEM: 'Sistem' };
export type ActivityActor = keyof typeof ACTOR_LABELS;
export type ActivityQuery = ApiQuery;
export interface Activity {
  id: string;
  coop_id: string;
  actor_type: ActivityActor;
  actor_id: string | null;
  action: string;
  tool_name: string | null;
  input: unknown;
  output: unknown;
  reason: string | null;
  batch_id: string | null;
  room_id: string | null;
  created_at: string;
}
export interface ActivityFilters {
  search: string;
  actor: ActivityActor | 'ALL';
  actorId: string;
  action: string;
  batchId: string;
  roomId: string;
  fromDate: string;
  toDate: string;
}
export const EMPTY_ACTIVITY_FILTERS: ActivityFilters = {
  search: '',
  actor: 'ALL',
  actorId: '',
  action: '',
  batchId: '',
  roomId: '',
  fromDate: '',
  toDate: '',
};
