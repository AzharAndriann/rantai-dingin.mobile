import { describe, expect, test } from 'bun:test';
import { AxiosError, CanceledError, type AxiosAdapter } from 'axios';
import { createAxiosTransport } from '../lib/axios-transport';
import { ApiRequestError, retryRead } from '../lib/request-error';

function setup() {
  let token = 'old-token';
  const expired: string[] = [];
  const connection: boolean[] = [];
  const client = createAxiosTransport({
    baseURL: 'https://backend.example/',
    getToken: () => token,
    onUnauthorized: (value) => expired.push(value),
    onConnectionChange: (value) => connection.push(value),
  });
  return {
    client,
    expired,
    connection,
    switchToken: () => {
      token = 'new-token';
    },
  };
}
const failure =
  (status: number, data?: unknown): AxiosAdapter =>
  async (config) => {
    throw new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, undefined, {
      data,
      status,
      statusText: 'error',
      headers: {},
      config,
    });
  };

describe('Axios error and session handling', () => {
  test('expires the token actually sent, even if another account logs in while awaiting response', async () => {
    const s = setup();
    s.client.defaults.adapter = async (config) => {
      expect(config.headers.get('Authorization')).toBe('Bearer old-token');
      s.switchToken();
      return failure(401, { error: 'Sesi berakhir' })(config);
    };
    await expect(s.client.get('/api/batches')).rejects.toMatchObject({ status: 401 });
    expect(s.expired).toEqual(['old-token']);
    expect(s.connection).toEqual([true]);
  });
  test('shows 403 without expiring the session and avoids retrying permission errors', async () => {
    const s = setup();
    s.client.defaults.adapter = failure(403);
    let caught: unknown;
    try {
      await s.client.get('/api/buyers');
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(ApiRequestError);
    expect(retryRead(0, caught)).toBe(false);
    expect(s.expired).toEqual([]);
  });
  test('recognizes network failure and recovery without retrying any mutation', async () => {
    const s = setup();
    s.client.defaults.adapter = async (config) => {
      throw new AxiosError('offline', 'ERR_NETWORK', config);
    };
    await expect(s.client.post('/api/batches', {})).rejects.toMatchObject({
      uncertain: true,
      kind: 'connection',
    });
    expect(s.connection).toEqual([false]);
    s.client.defaults.adapter = async (config) => ({
      data: [],
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    await s.client.get('/api/batches');
    expect(s.connection).toEqual([false, true]);
  });
  test('does not treat cancelled navigation as a lost connection', async () => {
    const s = setup();
    s.client.defaults.adapter = async () => {
      throw new CanceledError();
    };
    await expect(s.client.get('/api/batches')).rejects.toBeInstanceOf(CanceledError);
    expect(s.connection).toEqual([]);
  });
  test('keeps validation and lock errors distinct from uncertain writes', async () => {
    const s = setup();
    s.client.defaults.adapter = failure(409, { error: 'Selesaikan usulan aktif.' });
    await expect(s.client.patch('/api/batches/b1', {})).rejects.toMatchObject({
      status: 409,
      uncertain: false,
      message: 'Selesaikan usulan aktif.',
    });
    s.client.defaults.adapter = failure(502, 'Bad gateway');
    await expect(s.client.post('/api/offers', {})).rejects.toMatchObject({
      status: 502,
      uncertain: true,
    });
  });
  test('rejects missing backend configuration before calling the adapter', async () => {
    const client = createAxiosTransport({
      baseURL: undefined,
      getToken: () => null,
      onUnauthorized: () => {},
    });
    client.defaults.adapter = async () => {
      throw new Error('must not call adapter');
    };
    await expect(client.get('/api/rooms')).rejects.toMatchObject({
      kind: 'configuration',
      uncertain: false,
    });
  });
});

test('authenticated Axios endpoints cannot issue requests without a session', async () => {
  const client = createAxiosTransport({
    baseURL: 'https://backend.example',
    getToken: () => null,
    onUnauthorized: () => {},
  });
  client.defaults.adapter = async () => {
    throw new Error('must not reach network');
  };
  await expect(client.get('/api/batches')).rejects.toMatchObject({ status: 401, uncertain: false });
});
