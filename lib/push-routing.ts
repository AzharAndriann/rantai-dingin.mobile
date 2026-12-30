import type { Session } from './types';

type PushRoute =
  | '/temperature/new'
  | '/(app)/profil'
  | '/(app)'
  | '/(app)/persetujuan'
  | { pathname: '/room/[id]'; params: { id: string } };
export function pushNotificationRoute(
  data: Record<string, unknown>,
  user: Session['user'],
): PushRoute | null {
  if (
    (typeof data.coop_id === 'string' && data.coop_id !== user.coop_id) ||
    (typeof data.user_id === 'string' && data.user_id !== user.id)
  )
    return null;
  if (data.type === 'temperature_reminder')
    return user.role === 'STAFF' ? '/temperature/new' : null;
  if (data.type === 'push_test') return '/(app)/profil';
  if (data.type === 'temperature_alert') {
    if (
      user.role === 'MANAGER' &&
      typeof data.room_id === 'string' &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(data.room_id)
    ) {
      return { pathname: '/room/[id]', params: { id: data.room_id } };
    }
    return '/(app)';
  }
  return user.role === 'STAFF' ? '/(app)' : '/(app)/persetujuan';
}
