export type FailureKind = 'http' | 'connection' | 'timeout' | 'cancelled' | 'configuration';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly kind: FailureKind = status === undefined ? 'connection' : 'http',
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
  get uncertain() {
    return (
      !['cancelled', 'configuration'].includes(this.kind) &&
      (this.status === undefined || this.status === 408 || this.status >= 500)
    );
  }
}

export function responseMessage(status: number, detail?: unknown): string {
  if (typeof detail === 'string' && detail.trim()) return detail.trim().slice(0, 1000);
  if (status === 401) return 'Sesi telah berakhir. Silakan masuk kembali.';
  if (status === 403) return 'Akun Anda tidak memiliki akses untuk tindakan ini.';
  if (status === 404) return 'Data tidak ditemukan atau sudah dihapus.';
  if (status === 409)
    return 'Data telah berubah atau sedang terkunci. Perbarui sebelum melanjutkan.';
  if (status === 429) return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.';
  if (status >= 500) return 'Server sedang bermasalah. Coba muat ulang sebentar lagi.';
  return 'Permintaan gagal. Periksa isian lalu coba lagi.';
}

export function retryRead(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;
  if (!(error instanceof ApiRequestError)) return false;
  if (['cancelled', 'configuration'].includes(error.kind)) return false;
  return (
    error.status === undefined ||
    error.status === 408 ||
    error.status === 429 ||
    error.status >= 500
  );
}
