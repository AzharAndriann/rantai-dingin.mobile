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

// batch photo
export interface BatchPhoto {
    photo_key: string;
    photo_url?: string;
    expires_in?: number;
}

export interface BatchRoom {
    id: string;
    coop_id: string;
    name: string;
    ideal_temp_c: number;
    max_temp_c: number;
    status: "GREEN" | "YELLOW" | "RED";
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
    photo_url: string;
    photo_mime_type: string;
    photo_size_bytes: number;
    photo_etag: string;
    quality_score: number;
    quality_reason: string;
    quality_factor: number;
    remaining_hours: number;
    confidence: "HIGH" | "MEDIUM" | "LOW";
    priority_rank: number;
    status: "IN_STORAGE" | "SOLD" | "DISCARDED";
    sold_price_per_kg: number;
    sold_at: string;
    discarded_at: string;
    updated_at: string;
    species: Species;
    room: BatchRoom;
}

export type BatchQuery = ApiQuery 

export interface BatchPayload {
    code: string;
    species_id: string;
    room_id: string;
    fisherman_name: string;
    weight_kg: number;
    received_at: string;
    photo_key: string;
}