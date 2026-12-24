import type { Session } from './types';
import { serializeSessionStore } from './session-queue';
import { isSession } from './session-validation';
export { isSession } from './session-validation';

const SESSION_KEY = 'segarlaut.session';
function storage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    throw new Error(
      'Browser tidak mengizinkan penyimpanan sesi. Izinkan penyimpanan situs lalu masuk kembali.',
    );
  }
}

// Browser sessions survive refresh in this tab and end when the tab is closed.
// Native apps continue using SecureStore through session.ts.
export const sessionStore = serializeSessionStore({
  async get(): Promise<Session | null> {
    const saved = storage();
    const raw = saved?.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const session: unknown = JSON.parse(raw);
      if (isSession(session)) return session;
    } catch {
      /* Invalid saved data should not block the login screen. */
    }
    saved?.removeItem(SESSION_KEY);
    return null;
  },
  async set(session: Session) {
    const saved = storage();
    if (!saved) throw new Error('Sesi hanya dapat disimpan dari browser.');
    saved.setItem(SESSION_KEY, JSON.stringify(session));
  },
  async clear() {
    storage()?.removeItem(SESSION_KEY);
  },
});
