export interface ManualTemperatureInput {
  roomId: string;
  tempC: number;
  note: string;
}
export interface ManualTemperatureResult {
  id: string;
  room_id: string;
  temp_c: number;
  recorded_at: string;
  status: 'GREEN' | 'YELLOW' | 'RED';
  status_changed: boolean;
  notification_id: string | null;
  became_latest: boolean;
}
