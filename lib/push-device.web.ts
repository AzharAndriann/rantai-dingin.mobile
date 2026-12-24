import type { Session } from './types';

// Android FCM registration belongs to the native app, not browser sessions.
export async function unregisterAndroidPushDevice(session: Session): Promise<void> {
  void session;
}
