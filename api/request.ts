import { isAxiosError, type AxiosResponse } from 'axios';
import { expireSession, useAuth } from '@/lib/auth';
import type { ApiListResponse } from './base';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }
  get uncertain() {
    return this.status === undefined || this.status === 408 || this.status >= 500;
  }
}

export async function apiRequest<T>(request: () => Promise<AxiosResponse<T>>): Promise<T> {
  const token = useAuth.getState().session?.token;
  try {
    return (await request()).data;
  } catch (error) {
    if (!isAxiosError<{ error?: string }>(error)) throw error;
    const status = error.response?.status;
    if (status === 401 && token) expireSession(token);
    const detail = error.response?.data?.error;
    throw new ApiRequestError(
      typeof detail === 'string'
        ? detail
        : status === 403
          ? 'Akun Anda tidak memiliki akses untuk tindakan ini.'
          : status
            ? 'Permintaan gagal. Silakan coba lagi.'
            : 'Koneksi terputus atau melewati batas waktu. Periksa koneksi lalu coba lagi.',
      status,
    );
  }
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
