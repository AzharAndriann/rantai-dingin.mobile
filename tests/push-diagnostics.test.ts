import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { pushFailureDetails } from '../lib/push-diagnostics';
import { patchPushChannelDiagnostics } from '../plugins/withPushChannelDiagnostics';
test('native instrumentation preserves rejection and targets only the channel module', () => {
  const original = readFileSync(
    require
      .resolve('expo-modules-core/package.json')
      .replace(
        /package.json$/,
        'android/src/main/java/expo/modules/kotlin/functions/AsyncFunctionComponent.kt',
      ),
    'utf8',
  );
  const patched = patchPushChannelDiagnostics(original);
  expect(patched).toContain('moduleName == "ExpoNotificationChannelManager"');
  expect(patched).toContain('android.util.Log.e("SegarLautPush", "$moduleName.$name failed", e)');
  expect(patched).toContain('if (promiseImpl.wasSettled)');
  expect(patched).toContain('promiseImpl.reject(e.toCodedException())');
  expect(patchPushChannelDiagnostics(patched)).toBe(patched);
  const added = patched.slice(patched.indexOf('// SegarLaut:'), patched.indexOf('// The promise'));
  expect(added).not.toContain('args');
});
test('native instrumentation fails clearly on unexpected dependency source', () => {
  expect(() => patchPushChannelDiagnostics('class Changed {}')).toThrow(
    'Format expo-modules-core berubah',
  );
});
test('push diagnostics retains the failure stack without logging credential fields', () => {
  const failure = new Error('setNotificationChannelAsync rejected Bearer secret-value');
  Object.assign(failure, {
    config: { headers: { Authorization: 'request-secret' } },
    token: 'device-secret',
  });
  const detail = pushFailureDetails(failure);
  expect(detail).toContain('setNotificationChannelAsync');
  expect(detail).toContain('push-diagnostics.test.ts');
  expect(detail).not.toContain('secret-value');
  expect(detail).not.toContain('request-secret');
  expect(detail).not.toContain('device-secret');
  expect(pushFailureDetails(null)).toContain('tanpa detail');
});
