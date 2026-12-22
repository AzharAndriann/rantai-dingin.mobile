import { ApiQuery } from "../base";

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
    status: "GREEN" | "YELLOW" | "RED";
    readings: Reading[];
}

export type RoomQuery = ApiQuery