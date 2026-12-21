import { ApiQuery } from "../base";


// Species
export interface Species {
    id : string;
    name: string;
    base_shelf_life_hours: number;
    max_safe_temp_c: number;
    acceleration_per_deg_c: number;
    reference_price_per_kg: number;
}

export type SpeciesQuery = ApiQuery