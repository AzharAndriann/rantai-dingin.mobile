import type { ApiListResponse, ApiQuery } from '../base';

export interface Reading {
  id: string;
  room_id: string;
  temp_c: number;
  source: string;
  recorded_at: string;
}
export interface Room {
  id: string;
  coop_id: string;
  name: string;
  ideal_temp_c: number;
  max_temp_c: number;
  status: 'GREEN' | 'YELLOW' | 'RED';
  readings: Reading[];
}
export type RoomQuery = ApiQuery;
export type HistoryHours = 6 | 24 | 168;
export interface HistorySelection {
  hours: HistoryHours;
  from: string;
  to: string;
  page: number;
}
export interface RoomReadingsQuery {
  from: string;
  to: string;
  page: number;
  page_size: number;
}
export type RoomReadingPage = ApiListResponse<Reading & { above_limit: boolean }> & {
  room: Omit<Room, 'readings'>;
  from: string;
  to: string;
};
