import { expect, test } from 'bun:test';
import { isPushForUser, pushNotificationRoute } from '../lib/push-routing';
import type { Session } from '../lib/types';
const staff: Session['user'] = { id: 'staff-1', coop_id: 'coop-1', role: 'STAFF', name: 'Staf' };
const manager: Session['user'] = { ...staff, id: 'manager-1', role: 'MANAGER' };
test('staff hourly reminders open manual temperature input, while managers cannot open them', () => {
  const payload = { type: 'temperature_reminder', coop_id: 'coop-1' };
  expect(pushNotificationRoute(payload, staff)).toBe('/temperature/new');
  expect(pushNotificationRoute(payload, manager)).toBeNull();
});
test('foreign cooperative and user notifications are never routed', () => {
  expect(
    pushNotificationRoute({ type: 'temperature_reminder', coop_id: 'other' }, staff),
  ).toBeNull();
  expect(
    pushNotificationRoute({ type: 'temperature_reminder', user_id: 'other' }, staff),
  ).toBeNull();
});
test('existing alert, push test and approval routes remain available to the right role', () => {
  expect(pushNotificationRoute({ type: 'push_test' }, staff)).toBe('/settings/notifications');
  expect(pushNotificationRoute({ type: 'temperature_alert', room_id: 'room-1' }, manager)).toEqual({
    pathname: '/room/[id]',
    params: { id: 'room-1' },
  });
  expect(pushNotificationRoute({ type: 'temperature_alert', room_id: 'room-1' }, staff)).toBe(
    '/(app)',
  );
  expect(pushNotificationRoute({ type: 'temperature_alert', room_id: '../other' }, manager)).toBe(
    '/(app)',
  );
  expect(pushNotificationRoute({}, manager)).toBe('/(app)/persetujuan');
});

test('foreground presentation excludes reminders after switching to a manager account', () => {
  const payload = { type: 'temperature_reminder', coop_id: staff.coop_id };
  expect(isPushForUser(payload, manager)).toBe(false);
  expect(isPushForUser(payload, staff)).toBe(true);
  expect(isPushForUser({ ...payload, user_id: 'another-staff' }, staff)).toBe(false);
});
