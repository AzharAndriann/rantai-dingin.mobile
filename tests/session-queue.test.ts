import { expect, test } from 'bun:test';
import { serializeSessionStore } from '../lib/session-queue';
import type { Session } from '../lib/types';
const session: Session = {
  token: 'new-token',
  user: { id: 'u1', name: 'Manager', role: 'MANAGER', coop_id: 'c1' },
};

test('a slow expiration cleanup cannot delete the next saved login', async () => {
  let value: Session | null = null;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const store = serializeSessionStore({
    get: async () => value,
    set: async (next) => {
      value = next;
    },
    clear: async () => {
      await gate;
      value = null;
    },
  });
  const clearing = store.clear();
  const saving = store.set(session);
  const reading = store.get();
  release();
  await Promise.all([clearing, saving]);
  expect(await reading).toEqual(session);
});

test('a failed storage operation does not block future login or cleanup', async () => {
  let value: Session | null = null;
  let first = true;
  const store = serializeSessionStore({
    get: async () => value,
    set: async (next) => {
      if (first) {
        first = false;
        throw new Error('storage unavailable');
      }
      value = next;
    },
    clear: async () => {
      value = null;
    },
  });
  await expect(store.set(session)).rejects.toThrow('storage unavailable');
  await store.set(session);
  expect(await store.get()).toEqual(session);
  await store.clear();
  expect(await store.get()).toBeNull();
});
