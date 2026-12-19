export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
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
};

export function createApiClient({
  baseUrl,
  getToken,
  onUnauthorized,
  fetcher = fetch,
  timeoutMs = 20_000,
}: Dependencies) {
  return async function request<T>(path: string, options: ApiOptions = {}): Promise<T> {
    if (!baseUrl || !/^https?:\/\//.test(baseUrl)) {
      throw new Error(
        'Isi EXPO_PUBLIC_API_URL dengan alamat backend di .env, lalu mulai ulang Expo.',
      );
    }
    const { authenticated = true, timeoutMs: requestTimeout = timeoutMs, ...init } = options;
    const token = authenticated ? await getToken() : null;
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
      const response = await fetcher(`${baseUrl.replace(/\/+$/, '')}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });
      if (!response.ok) {
        if (response.status === 401 && token) onUnauthorized(token);
        const body: unknown = await response.json().catch(() => null);
        const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
        const message = record.error ?? record.message;
        throw new ApiError(
          response.status,
          typeof message === 'string' ? message : `HTTP ${response.status}`,
        );
      }
      if (response.status === 204) return undefined as T;
      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (controller.signal.aborted) {
        throw new Error(
          init.signal?.aborted
            ? 'Permintaan dibatalkan.'
            : 'Server terlalu lama merespons. Coba lagi.',
        );
      }
      throw new Error('Tidak dapat menghubungi server. Periksa koneksi dan alamat backend.');
    } finally {
      clearTimeout(timeout);
      init.signal?.removeEventListener('abort', abort);
    }
  };
}
