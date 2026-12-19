import { create } from 'zustand';
import { api, setUnauthorizedHandler } from './api';
import { isSession, sessionStore } from './session';
import type { Session } from './types';

interface AuthState {
  session: Session | null;
  ready: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  session: null,
  ready: false,
  error: null,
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
    await sessionStore.clear();
    set({ session: null, error: null });
  },
}));

export function expireSession(token: string) {
  if (useAuth.getState().session?.token !== token) return;
  useAuth.setState({ session: null, error: 'Sesi telah berakhir. Silakan masuk kembali.' });
  void sessionStore.clear().catch(() => {
    useAuth.setState({
      error: 'Sesi berakhir. Penyimpanan sesi gagal dibersihkan; silakan masuk kembali.',
    });
  });
}

setUnauthorizedHandler(expireSession);
