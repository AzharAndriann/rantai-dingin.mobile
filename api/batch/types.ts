import { ApiQuery } from '../base';

// Species
export interface Species {
  id: string;
  name: string;
  base_shelf_life_hours: number;
  max_safe_temp_c: number;
  acceleration_per_deg_c: number;
  reference_price_per_kg: number;
}

export type SpeciesQuery = ApiQuery;

// batch photo
export interface BatchPhoto {
  photo_key: string;
  photo_url?: string;
  expires_in?: number | null;
}

export interface BatchRoom {
  id: string;
  coop_id: string;
  name: string;
  ideal_temp_c: number;
  max_temp_c: number;
  status: 'GREEN' | 'YELLOW' | 'RED';
}

// batch
export interface Batch {
  id: string;
  code: string;
  coop_id: string;
  species_id: string;
  room_id: string;
  fisherman_name: string;
  weight_kg: number;
  received_at: string;
  photo_url: string | null;
  photo_mime_type: string | null;
  photo_size_bytes: number | null;
  photo_etag: string | null;
  quality_score: number | null;
  quality_reason: string | null;
  quality_factor: number;
  remaining_hours: number | null;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  priority_rank: number | null;
  status: 'IN_STORAGE' | 'SOLD' | 'DISCARDED';
  sold_price_per_kg: number | null;
  sold_at: string | null;
  discarded_at: string | null;
  updated_at: string;
  species: Species;
  room: BatchRoom;
}

export type BatchQuery = ApiQuery;

export const BATCH_STATUS_LABELS = {
  IN_STORAGE: 'Dalam penyimpanan',
  SOLD: 'Terjual',
  DISCARDED: 'Dibuang',
} as const;
export const STOCK_SORT_LABELS = {
  PRIORITY: 'Prioritas tertinggi',
  OLDEST: 'Penerimaan terlama',
  NEWEST: 'Penerimaan terbaru',
  REMAINING: 'Umur simpan terpendek',
  WEIGHT_DESC: 'Berat terbesar',
  WEIGHT_ASC: 'Berat terkecil',
  CODE: 'Kode A–Z',
} as const;
export interface StockOption {
  id: string;
  name: string;
}
export interface StockFilters {
  search: string;
  status: Batch['status'] | 'ALL';
  roomId: string;
  speciesId: string;
  sort: keyof typeof STOCK_SORT_LABELS;
}
export const DEFAULT_STOCK_FILTERS: StockFilters = {
  search: '',
  status: 'IN_STORAGE',
  roomId: '',
  speciesId: '',
  sort: 'PRIORITY',
};

export interface BatchPayload {
  code: string;
  species_id: string;
  room_id: string;
  fisherman_name: string;
  weight_kg: number;
  received_at: string;
  photo_key: string;
}
