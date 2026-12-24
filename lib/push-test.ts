import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useAuth } from './auth';
import { registerAndroidPushDevice, getRegisteredAndroidPushDeviceId } from './push-device';

export function pushTestUnavailableReason(): string | null {
  if (Platform.OS !== 'android') return 'Tes push ini tersedia pada aplikasi Android.';
  if (isRunningInExpoGo() || Constants.executionEnvironment === ExecutionEnvironment.StoreClient)
    return 'Push FCM tidak tersedia di Expo Go. Buka APK SegarLaut hasil build EAS untuk menguji push.';
  if (!Device.isDevice) return 'Gunakan HP Android untuk tes push ini.';
  if (process.env.EXPO_PUBLIC_PUSH_ENABLED !== 'true')
    return 'Push notifikasi belum diaktifkan pada build ini.';
  return null;
}
export async function preparePushTest(isMounted: () => boolean): Promise<string> {
  const reason = pushTestUnavailableReason();
  if (reason) throw new Error(reason);
  const session = useAuth.getState().session;
  if (!session) throw new Error('Silakan login kembali.');
  const isCurrent = () =>
    isMounted() &&
    !useAuth.getState().loggingOut &&
    useAuth.getState().session?.token === session.token;
  const notifications = await import('expo-notifications');
  await notifications.setNotificationChannelAsync('default', {
    name: 'Peringatan SegarLaut',
    importance: notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
  });
  const channel = await notifications.getNotificationChannelAsync('default');
  if (channel?.importance === notifications.AndroidImportance.NONE)
    throw new Error(
      'Aktifkan kanal Peringatan SegarLaut di pengaturan notifikasi Android, lalu coba lagi.',
    );
  const existing = await notifications.getPermissionsAsync();
  const permission = existing.granted ? existing : await notifications.requestPermissionsAsync();
  if (!permission.granted)
    throw new Error('Izinkan notifikasi untuk SegarLaut di pengaturan Android, lalu coba lagi.');
  if (!isCurrent()) throw new Error('Sesi berubah. Buka ulang pengaturan dan coba lagi.');
  const native = await notifications.getDevicePushTokenAsync();
  if (native.type !== 'android' || typeof native.data !== 'string')
    throw new Error('Token push Android tidak tersedia.');
  await registerAndroidPushDevice(native.data, session, isCurrent, true);
  if (!isCurrent()) throw new Error('Sesi berubah. Buka ulang pengaturan dan coba lagi.');
  const id = await getRegisteredAndroidPushDeviceId(session);
  if (!id) throw new Error('Perangkat belum terdaftar. Coba lagi setelah login.');
  return id;
}
