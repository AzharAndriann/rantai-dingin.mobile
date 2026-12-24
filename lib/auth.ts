import { create } from 'zustand';
import { api, setUnauthorizedHandler } from './api';
import { isSession, sessionStore } from './session';
import type { Session } from './types';
import { unregisterAndroidPushDevice } from './push-device';

interface AuthState {
  session: Session | null;
  ready: boolean;
  error: string | null;
  loggingOut: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  session: null,
  ready: false,
  error: null,
  loggingOut: false,
  hydrate: async () => {
    try {
      set({ session: await sessionStore.get(), ready: true });
    } catch {
      set({
        session: null,
        ready: true,
        error: 'Sesi tersimpan tidak dapat dibaca. Silakan masuk kembali.',
      });
    }
  },
  login: async (email, password) => {
    const session = await api<Session>('/api/auth/login', {
      method: 'POST',
      authenticated: false,
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    if (!isSession(session)) throw new Error('Respons login backend tidak sesuai kontrak.');
    await sessionStore.set(session);
    set({ session, error: null });
  },
  logout: async () => {
    if (get().loggingOut) return;
    const session = get().session;
    set({ loggingOut: true });
    try {
      if (session) await unregisterAndroidPushDevice(session);
      if (get().session?.token !== session?.token) return;
      await sessionStore.clear();
      if (get().session?.token === session?.token) set({ session: null, error: null });
    } finally {
      set({ loggingOut: false });
    }
  },
}));

export function expireSession(token: string) {
  if (useAuth.getState().session?.token !== token) return;
  useAuth.setState({ session: null, error: 'Sesi telah berakhir. Silakan masuk kembali.' });
  void sessionStore.clear().catch(() => {
    if (!useAuth.getState().session)
      useAuth.setState({
        error: 'Sesi berakhir. Penyimpanan sesi gagal dibersihkan; silakan masuk kembali.',
      });
  });
}

setUnauthorizedHandler(expireSession);
