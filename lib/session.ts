import * as SecureStore from 'expo-secure-store';
import type { Session } from './types';

const SESSION_KEY = 'segarlaut.session';

export function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Session>;
  return (
    typeof candidate.token === 'string' &&
    candidate.token.length > 0 &&
    !!candidate.user &&
    typeof candidate.user.id === 'string' &&
    typeof candidate.user.name === 'string' &&
    typeof candidate.user.coop_id === 'string' &&
    ['MANAGER', 'STAFF'].includes(candidate.user.role)
  );
}

export const sessionStore = {
  async get(): Promise<Session | null> {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    try {
      const session: unknown = JSON.parse(raw);
      if (isSession(session)) return session;
    } catch {
      // A malformed saved session must not prevent the login screen from opening.
    }
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return null;
  },
  set: (session: Session) => SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session)),
  clear: () => SecureStore.deleteItemAsync(SESSION_KEY),
};
