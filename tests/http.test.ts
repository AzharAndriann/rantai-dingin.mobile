import { describe, expect, test } from 'bun:test';
import { ApiError, createApiClient, type Fetcher } from '../lib/http';

const defaults = {
  baseUrl: 'http://localhost:3000/',
  getToken: async () => 'test-session',
  onUnauthorized: () => {},
};

describe('API transport', () => {
  test('normalizes the base URL and attaches the bearer token', async () => {
    let target: unknown;
    let headers: Headers | undefined;
    const api = createApiClient({
      ...defaults,
      fetcher: (async (url, init) => {
        target = url;
        headers = new Headers(init?.headers);
        return Response.json([{ id: 'room-1' }]);
      }) as Fetcher,
    });
    expect(await api('/api/rooms')).toEqual([{ id: 'room-1' }]);
    expect(target).toBe('http://localhost:3000/api/rooms');
    expect(headers?.get('Authorization')).toBe('Bearer test-session');
  });

  test('login does not read or send an existing session', async () => {
    const api = createApiClient({
      ...defaults,
      getToken: async () => {
        throw new Error('must not read token');
      },
      fetcher: (async (_url, init) => {
        expect(new Headers(init?.headers).has('Authorization')).toBe(false);
        return Response.json({ token: 'new-session' });
      }) as Fetcher,
    });
    await api('/api/auth/login', { authenticated: false, method: 'POST', body: '{}' });
  });

  test('expires authenticated sessions on 401 and preserves backend errors', async () => {
    let expired: string | undefined;
    const api = createApiClient({
      ...defaults,
      onUnauthorized: (token) => {
        expired = token;
      },
      fetcher: (async () => Response.json({ error: 'Sesi berakhir' }, { status: 401 })) as Fetcher,
    });
    await expect(api('/api/rooms')).rejects.toThrow('Sesi berakhir');
    expect(expired).toBe('test-session');
  });

  test('handles empty success and non-JSON error responses', async () => {
    const empty = createApiClient({
      ...defaults,
      fetcher: (async () => new Response(null, { status: 204 })) as Fetcher,
    });
    expect(await empty('/api/auth/device-token')).toBeUndefined();
    const failure = createApiClient({
      ...defaults,
      fetcher: (async () => new Response('Bad gateway', { status: 502 })) as Fetcher,
    });
    await expect(failure('/api/rooms')).rejects.toBeInstanceOf(ApiError);
    await expect(failure('/api/rooms')).rejects.toThrow('Server sedang bermasalah');
  });

  test('rejects missing configuration before fetching', async () => {
    const api = createApiClient({ ...defaults, baseUrl: undefined });
    await expect(api('/api/rooms')).rejects.toThrow('EXPO_PUBLIC_API_URL');
  });

  test('aborts timed out requests', async () => {
    const api = createApiClient({
      ...defaults,
      timeoutMs: 5,
      fetcher: ((_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        })) as Fetcher,
    });
    await expect(api('/api/rooms')).rejects.toThrow('Server terlalu lama merespons');
  });
});

test('a malformed success response is a contract error, not a connection failure', async () => {
  const states: boolean[] = [];
  const api = createApiClient({
    ...defaults,
    onConnectionChange: (value) => states.push(value),
    fetcher: (async () => new Response('<html>gateway</html>')) as Fetcher,
  });
  await expect(api('/api/auth/me')).rejects.toMatchObject({ status: 502, uncertain: true });
  expect(states).toEqual([true]);
});

test('pre-cancelled reads do not hit the network or change connection state', async () => {
  const controller = new AbortController();
  controller.abort();
  const states: boolean[] = [];
  const api = createApiClient({
    ...defaults,
    onConnectionChange: (value) => states.push(value),
    fetcher: (async () => {
      throw new Error('must not fetch');
    }) as Fetcher,
  });
  await expect(api('/api/rooms', { signal: controller.signal })).rejects.toMatchObject({
    kind: 'cancelled',
    uncertain: false,
  });
  expect(states).toEqual([]);
});
