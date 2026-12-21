import { ApiQuery } from "../base";

export interface Buyer {
    id: string;
    coop_id: string;
    name: string;
    contact: string;
    channel: string;
    interested_species: string[];
    offered_price_per_kg: number;
}

export interface BuyerPayload {
    name: string;
    contact: string;
    channel: string;
    interested_species: string[];
    offered_price_per_kg: number;
}

export type BuyerQuery = ApiQuery