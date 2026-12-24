import type { Batch, BatchRoom } from '../batch/types';
import type { Reading } from '../room/types';

export interface DashboardRoom extends BatchRoom {
  latest_reading: Reading | null;
  reading_stale: boolean;
}
export interface DashboardOverview {
  generated_at: string;
  timezone: 'Asia/Jakarta';
  summary: {
    active_batches: number;
    stock_kg: number;
    pending_approvals: number;
    unestimated_batches: number;
    room_status_counts: { green: number; yellow: number; red: number };
  };
  stock_by_species: {
    species_id: string;
    species_name: string;
    batch_count: number;
    weight_kg: number;
  }[];
  rooms: DashboardRoom[];
  top_risk_batches: Batch[];
  note: string;
}
