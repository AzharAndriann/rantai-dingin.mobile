import { create, isAxiosError, isCancel } from 'axios';
import { ApiRequestError, responseMessage } from './request-error';

export function createAxiosTransport({
  baseURL,
  getToken,
  onUnauthorized,
  onConnectionChange = () => {},
}: {
  baseURL: string | undefined;
  getToken: () => string | null;
  onUnauthorized: (token: string) => void;
  onConnectionChange?: (reachable: boolean) => void;
}) {
  const client = create({ baseURL: baseURL?.replace(/\/+$/, ''), timeout: 20_000 });
  client.interceptors.request.use((config) => {
    if (!baseURL || !/^https?:\/\//.test(baseURL))
      throw new ApiRequestError(
        'Alamat backend aplikasi belum dikonfigurasi.',
        undefined,
        'configuration',
      );
    const token = getToken();
    if (!token && !config.headers.has('Authorization'))
      throw new ApiRequestError('Sesi telah berakhir. Silakan masuk kembali.', 401);
    if (token && !config.headers.has('Authorization'))
      config.headers.set('Authorization', 'Bearer ' + token);
    return config;
  });
  client.interceptors.response.use(
    (response) => {
      onConnectionChange(true);
      return response;
    },
    (failure: unknown) => {
      if (!isAxiosError(failure)) return Promise.reject(failure);
      if (isCancel(failure) || failure.config?.signal?.aborted) return Promise.reject(failure);
      const status = failure.response?.status;
      onConnectionChange(status !== undefined);
      const authorization = failure.config?.headers.get('Authorization');
      if (
        status === 401 &&
        typeof authorization === 'string' &&
        authorization.startsWith('Bearer ')
      )
        onUnauthorized(authorization.slice(7));
      const body: unknown = failure.response?.data;
      const detail =
        body && typeof body === 'object' ? (body as Record<string, unknown>).error : undefined;
      const timeout = failure.code === 'ECONNABORTED' || failure.code === 'ETIMEDOUT';
      return Promise.reject(
        new ApiRequestError(
          status !== undefined
            ? responseMessage(status, detail)
            : timeout
              ? 'Server terlalu lama merespons. Periksa status sebelum mengulangi penyimpanan.'
              : 'Koneksi ke server terputus. Periksa koneksi lalu coba muat ulang.',
          status,
          status !== undefined ? 'http' : timeout ? 'timeout' : 'connection',
        ),
      );
    },
  );
  return client;
}
