import { describe, expect, test } from 'bun:test';
import { AxiosError, type AxiosAdapter, type AxiosInstance } from 'axios';
import { createAxiosTransport } from '../lib/axios-transport';
import { createBatchOperations } from '../api/batch/operations';
import type { Session } from '../lib/types';
const session: Session = {
  token: 'session-one',
  user: { id: 'u1', name: 'Staf', role: 'STAFF', coop_id: 'c1' },
};
const values = {
  code: 'B1',
  fisherman_name: 'Nelayan',
  weight_kg: 15,
  species_id: 's1',
  room_id: 'r1',
  received_at: '2026-12-24T01:00:00Z',
};
const photo = () => {
  const form = new FormData();
  form.append('file', new Blob(['photo'], { type: 'image/jpeg' }), 'fish.jpg');
  return form;
};
function client(): AxiosInstance {
  return createAxiosTransport({
    baseURL: 'https://backend.example',
    getToken: () => session.token,
    onUnauthorized: () => {},
  });
}

describe('batch upload and save workflow', () => {
  test('uploads first, then creates exactly once using the returned photo key', async () => {
    const c = client();
    const calls: string[] = [];
    c.defaults.adapter = async (config) => {
      calls.push(config.url!);
      expect(config.headers.get('Authorization')).toBe('Bearer session-one');
      if (config.url?.endsWith('/photo')) {
        expect(config.data).toBeInstanceOf(FormData);
        return {
          data: { photo_key: 'c1/photo.jpg' },
          status: 200,
          statusText: 'OK',
          config,
          headers: {},
        };
      }
      expect(JSON.parse(config.data)).toEqual({ ...values, photo_key: 'c1/photo.jpg' });
      return { data: { id: 'b1' }, status: 201, statusText: 'OK', config, headers: {} };
    };
    expect(
      await createBatchOperations(c, () => session).create({ ...values, formData: photo() }),
    ).toEqual({ id: 'b1' });
    expect(calls).toEqual(['/api/batches/photo', '/api/batches']);
  });
  test('editing metadata leaves the existing photo and quality untouched by omitting photo_key', async () => {
    const c = client();
    let calls = 0;
    c.defaults.adapter = async (config) => {
      calls++;
      expect(config.method).toBe('patch');
      expect(JSON.parse(config.data)).toEqual(values);
      expect(JSON.parse(config.data)).not.toHaveProperty('photo_key');
      return { data: { id: 'b1' }, status: 200, statusText: 'OK', config, headers: {} };
    };
    await createBatchOperations(c, () => session).edit({ ...values, id: 'b1' });
    expect(calls).toBe(1);
  });
  test('creating without an optional photo does not call the upload endpoint', async () => {
    const c = client();
    c.defaults.adapter = async (config) => {
      expect(config.url).toBe('/api/batches');
      return { data: { id: 'b1' }, status: 201, statusText: 'OK', config, headers: {} };
    };
    await createBatchOperations(c, () => session).create(values);
  });
  test('failed upload stops before creating a batch and is safe to try again', async () => {
    const c = client();
    const calls: string[] = [];
    c.defaults.adapter = async (config) => {
      calls.push(config.url!);
      throw new AxiosError('offline', 'ERR_NETWORK', config);
    };
    await expect(
      createBatchOperations(c, () => session).create({ ...values, formData: photo() }),
    ).rejects.toMatchObject({ phase: 'photo', uncertain: false });
    expect(calls).toEqual(['/api/batches/photo']);
  });
  test('a write timeout is uncertain and is never automatically retried', async () => {
    const c = client();
    let calls = 0;
    c.defaults.adapter = async (config) => {
      calls++;
      throw new AxiosError('timeout', 'ECONNABORTED', config);
    };
    await expect(createBatchOperations(c, () => session).create(values)).rejects.toMatchObject({
      phase: 'batch',
      uncertain: true,
    });
    expect(calls).toBe(1);
  });
  test('changing account during upload cannot submit a batch under the next account', async () => {
    const c = client();
    let current: Session | null = session;
    const calls: string[] = [];
    c.defaults.adapter = async (config) => {
      calls.push(config.url!);
      current = null;
      return {
        data: { photo_key: 'c1/photo.jpg' },
        status: 200,
        statusText: 'OK',
        config,
        headers: {},
      };
    };
    await expect(
      createBatchOperations(c, () => current).create({ ...values, formData: photo() }),
    ).rejects.toMatchObject({ status: 401 });
    expect(calls).toEqual(['/api/batches/photo']);
  });
  test('does not create a batch from a malformed or foreign upload response', async () => {
    const c = client();
    let count = 0;
    const adapter: AxiosAdapter = async (config) => {
      count++;
      return {
        data: { photo_key: 'other-coop/photo.jpg' },
        status: 200,
        statusText: 'OK',
        config,
        headers: {},
      };
    };
    c.defaults.adapter = adapter;
    await expect(
      createBatchOperations(c, () => session).create({ ...values, formData: photo() }),
    ).rejects.toMatchObject({ phase: 'photo', status: 502 });
    expect(count).toBe(1);
  });
  test('blocks a second submission before the first write has settled', async () => {
    const c = client();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    c.defaults.adapter = async (config) => {
      calls++;
      await gate;
      return { data: { id: 'b1' }, status: 201, statusText: 'OK', config, headers: {} };
    };
    const ops = createBatchOperations(c, () => session);
    const first = ops.create(values);
    await expect(ops.create(values)).rejects.toMatchObject({ status: 409 });
    release();
    await first;
    expect(calls).toBe(1);
  });
});
