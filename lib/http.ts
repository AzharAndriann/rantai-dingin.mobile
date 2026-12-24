import { ApiRequestError, responseMessage, type FailureKind } from './request-error';

export class ApiError extends ApiRequestError {
  constructor(status: number, message: string, kind?: FailureKind) {
    super(message, status, kind);
    this.name = 'ApiError';
  }
}

export type Fetcher = (...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>;
type ApiOptions = RequestInit & { authenticated?: boolean; timeoutMs?: number };
type Dependencies = {
  baseUrl: string | undefined;
  getToken: () => Promise<string | null>;
  onUnauthorized: (token: string) => void;
  fetcher?: Fetcher;
  timeoutMs?: number;
  onConnectionChange?: (reachable: boolean) => void;
};

export function createApiClient({
  baseUrl,
  getToken,
  onUnauthorized,
  fetcher = fetch,
  timeoutMs = 20_000,
  onConnectionChange = () => {},
}: Dependencies) {
  return async function request<T>(path: string, options: ApiOptions = {}): Promise<T> {
    if (!baseUrl || !/^https?:\/\//.test(baseUrl)) {
      throw new ApiRequestError(
        'Alamat backend aplikasi belum dikonfigurasi (EXPO_PUBLIC_API_URL).',
        undefined,
        'configuration',
      );
    }
    const { authenticated = true, timeoutMs: requestTimeout = timeoutMs, ...init } = options;
    const token = authenticated ? await getToken() : null;
    if (authenticated && !token) throw new ApiError(401, responseMessage(401));
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const controller = new AbortController();
    const abort = () => controller.abort();
    if (init.signal?.aborted) abort();
    init.signal?.addEventListener('abort', abort);
    const timeout = setTimeout(abort, requestTimeout);
    try {
      if (controller.signal.aborted)
        throw new ApiRequestError('Permintaan dibatalkan.', undefined, 'cancelled');
      const response = await fetcher(`${baseUrl.replace(/\/+$/, '')}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });
      onConnectionChange(true);
      if (!response.ok) {
        if (response.status === 401 && token) onUnauthorized(token);
        const body: unknown = await response.json().catch(() => null);
        const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
        const message = record.error ?? record.message;
        throw new ApiError(response.status, responseMessage(response.status, message));
      }
      if (response.status === 204) return undefined as T;
      try {
        return (await response.json()) as T;
      } catch {
        throw new ApiError(
          502,
          'Respons server tidak sesuai format JSON. Periksa status sebelum mengulang tindakan.',
        );
      }
    } catch (error) {
      if (error instanceof ApiRequestError) throw error;
      if (controller.signal.aborted) {
        if (!init.signal?.aborted) onConnectionChange(false);
        throw new ApiRequestError(
          init.signal?.aborted
            ? 'Permintaan dibatalkan.'
            : 'Server terlalu lama merespons. Coba lagi.',
          undefined,
          init.signal?.aborted ? 'cancelled' : 'timeout',
        );
      }
      onConnectionChange(false);
      throw new ApiRequestError(
        'Tidak dapat menghubungi server. Periksa koneksi dan alamat backend.',
      );
    } finally {
      clearTimeout(timeout);
      init.signal?.removeEventListener('abort', abort);
    }
  };
}
