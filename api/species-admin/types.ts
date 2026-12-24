export type { Species } from '../batch/types';
export interface SpeciesPayload {
  name: string;
  base_shelf_life_hours: number;
  max_safe_temp_c: number;
  acceleration_per_deg_c: number;
  reference_price_per_kg: number;
}
