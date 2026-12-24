export type Role = 'MANAGER' | 'STAFF';
export type RoomStatus = 'GREEN' | 'YELLOW' | 'RED';

export interface Session {
  token: string;
  user: { id: string; name: string; role: Role; coop_id: string };
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
  delivery_status:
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
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  coop_id: string;
  created_at: string;
  cooperative: { id: string; name: string };
}

export interface TemperatureReading {
  id: string;
  temp_c: number;
  recorded_at: string;
}

export interface Room {
  id: string;
  name: string;
  status: RoomStatus;
  max_temp_c: number;
  readings: TemperatureReading[];
}

export interface Species {
  id: string;
  name: string;
}

export interface Batch {
  id: string;
  code: string;
  fisherman_name: string;
  weight_kg: number;
  remaining_hours: number | null;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  priority_rank: number | null;
  photo_url: string | null;
  species: Species;
  room: Room;
}

export interface CreateBatchInput {
  code: string;
  species_id: string;
  room_id: string;
  fisherman_name: string;
  weight_kg: number;
  photo_key?: string;
}

export interface RoomReadings {
  room: Room;
  readings: TemperatureReading[];
  total: number;
  has_more: boolean;
}
