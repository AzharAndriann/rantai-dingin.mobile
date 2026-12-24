import type { AxiosResponse } from 'axios';
import { ApiRequestError } from '@/lib/request-error';
import type { ApiListResponse } from './base';
export { ApiRequestError } from '@/lib/request-error';

export async function apiRequest<T>(request: () => Promise<AxiosResponse<T>>): Promise<T> {
  return (await request()).data;
}

export function checkedListPage<T>(response: ApiListResponse<T>, requestedPage: number) {
  const meta = response?.meta;
  if (
    !Array.isArray(response?.data) ||
    !meta ||
    meta.page !== requestedPage ||
    !Number.isSafeInteger(meta.total) ||
    meta.total < 0 ||
    !Number.isSafeInteger(meta.total_page) ||
    meta.total_page < 0 ||
    !Number.isSafeInteger(meta.page_size) ||
    meta.page_size < 1 ||
    response.data.length > meta.page_size ||
    meta.total_page !== Math.ceil(meta.total / meta.page_size)
  )
    throw new ApiRequestError('Respons daftar tidak sesuai kontrak backend.', 502);
  return response;
}
