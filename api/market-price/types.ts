export interface MarketQuote {
  id: string;
  source: string;
  source_url: string;
  species_name: string;
  port: string;
  province: string;
  regency: string;
  data_date: string;
  retrieved_at: string;
  price_per_kg: number;
  volume_kg: number;
  currency: 'IDR';
  unit: 'kg';
  market_level: 'PRODUCER';
  age_days: number;
  is_stale: boolean;
}
export interface MarketStatus {
  enabled: boolean;
  source: string;
  source_url: string;
  status: 'IDLE' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  last_attempt_at: string | null;
  last_success_at: string | null;
  data_date: string | null;
  record_count: number;
  error: string | null;
  max_age_days: number;
  is_stale: boolean;
  schedule: string;
}
export interface SpeciesPrices {
  species: { id: string; name: string };
  source: string;
  source_url: string;
  status: 'AVAILABLE' | 'STALE' | 'UNAVAILABLE';
  quotes: (MarketQuote & { match_type: 'EXACT_NAME' | 'NAME_GROUP' })[];
  total_quotes: number;
  warnings: string[];
  reference: { source: 'SPECIES_REFERENCE'; price_per_kg: number; is_market_price: false };
}
