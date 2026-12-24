import { expireSession, useAuth } from '@/lib/auth';
import { createAxiosTransport } from './axios-transport';
import { reportConnection } from './connection';

export const axiosClient = createAxiosTransport({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  getToken: () => useAuth.getState().session?.token ?? null,
  onUnauthorized: expireSession,
  onConnectionChange: reportConnection,
});
