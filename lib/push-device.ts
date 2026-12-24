import * as SecureStore from 'expo-secure-store';
import { api } from './api';
import { ApiError } from './http';
import type { Session } from './types';

const STORAGE_KEY = 'segarlaut.push-device';
interface Registration {
  id: string;
  userId: string;
  nativeToken: string;
  registeredAt: number;
}

// Serialize token rotation, session changes, and logout so a late cleanup
// cannot delete a registration just created by the next session.
let pending: Promise<unknown> = Promise.resolve();
function serialize<T>(work: () => Promise<T>): Promise<T> {
  const task = pending.then(work);
  pending = task.catch(() => undefined);
  return task;
}

async function readRegistration(): Promise<Registration | null> {
  const raw = await SecureStore.getItemAsync(STORAGE_KEY);
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (value && typeof value === 'object') {
      const registration = value as Partial<Registration>;
      if (
        typeof registration.id === 'string' &&
        typeof registration.userId === 'string' &&
        typeof registration.nativeToken === 'string' &&
        typeof registration.registeredAt === 'number'
      )
        return registration as Registration;
    }
  } catch {
    // A stale local record should not stop a new registration.
  }
  await SecureStore.deleteItemAsync(STORAGE_KEY);
  return null;
}

async function removeDevice(id: string, jwt: string) {
  try {
    await api('/api/notifications/devices/' + encodeURIComponent(id), {
      method: 'DELETE',
      authenticated: false,
      headers: { Authorization: 'Bearer ' + jwt },
      timeoutMs: 5000,
    });
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }
}

export function registerAndroidPushDevice(
  nativeToken: string,
  session: Session,
  isCurrentSession: () => boolean,
  force = false,
) {
  return serialize(async () => {
    if (!isCurrentSession()) return;
    if (
      nativeToken.length < 20 ||
      nativeToken.length > 4096 ||
      /^(Expo|Exponent)PushToken\[/.test(nativeToken)
    )
      throw new Error('Token FCM Android tidak valid.');
    const previous = await readRegistration();
    if (!isCurrentSession()) return;
    if (
      !force &&
      previous?.userId === session.user.id &&
      previous.nativeToken === nativeToken &&
      Date.now() - previous.registeredAt < 60000
    )
      return;

    // Pin this request to the session that obtained the token. Do not let the
    // generic client replace it with a newer account's JWT during a switch.
    const device = await api<{ id: string }>('/api/notifications/devices', {
      method: 'POST',
      authenticated: false,
      headers: { Authorization: 'Bearer ' + session.token },
      body: JSON.stringify({ token: nativeToken, platform: 'android' }),
      timeoutMs: 8000,
    });
    if (!device || typeof device.id !== 'string' || !device.id)
      throw new Error('Respons registrasi perangkat tidak valid.');
    if (!isCurrentSession()) {
      await removeDevice(device.id, session.token);
      return;
    }
    await SecureStore.setItemAsync(
      STORAGE_KEY,
      JSON.stringify({
        id: device.id,
        userId: session.user.id,
        nativeToken,
        registeredAt: Date.now(),
      }),
    );
    if (previous && previous.userId === session.user.id && previous.id !== device.id) {
      await removeDevice(previous.id, session.token).catch(() => {
        console.warn('Pendaftaran token notifikasi lama belum dapat dihapus.');
      });
    }
  });
}

export function unregisterAndroidPushDevice(session: Session) {
  return serialize(async () => {
    const registration = await readRegistration();
    if (!registration || registration.userId !== session.user.id) return;
    await removeDevice(registration.id, session.token);
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  }).catch(() => {
    // Logout must remain possible offline. A subsequent login rebinds the token;
    // the server also removes tokens that FCM reports as no longer registered.
    console.warn('Perangkat notifikasi belum dapat dilepas dari backend.');
  });
}

export function getRegisteredAndroidPushDeviceId(session: Session): Promise<string | null> {
  return serialize(async () => {
    const registration = await readRegistration();
    return registration?.userId === session.user.id ? registration.id : null;
  });
}
