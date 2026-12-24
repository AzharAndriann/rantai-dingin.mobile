import * as SecureStore from 'expo-secure-store';
import type { Session } from './types';
import { serializeSessionStore } from './session-queue';
import { isSession } from './session-validation';
export { isSession } from './session-validation';

const SESSION_KEY = 'segarlaut.session';

export const sessionStore = serializeSessionStore({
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
});
