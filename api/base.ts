export type ApiSingleResponse<T> = T
export interface MetaResponse {
    total: number;
    total_page: number;
    page: number;
    page_size: number;
}

export type ApiListResponse<T> = {
    data: T[];
    meta: MetaResponse;
}

export type ApiQuery = {
    page?: number;
    page_size?: number;
    search?: string | null;
}