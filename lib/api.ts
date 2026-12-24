import { createApiClient } from './http';
import { sessionStore } from './session';
import { reportConnection } from './connection';

export const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
let unauthorizedHandler: (token: string) => void = () => {};

export function setUnauthorizedHandler(handler: (token: string) => void) {
  unauthorizedHandler = handler;
}

export const api = createApiClient({
  baseUrl: API_URL,
  getToken: async () => (await sessionStore.get())?.token ?? null,
  onUnauthorized: (token) => unauthorizedHandler(token),
  onConnectionChange: reportConnection,
});
