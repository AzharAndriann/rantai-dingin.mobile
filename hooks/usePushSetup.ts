import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import type { DevicePushToken, EventSubscription, NotificationResponse } from 'expo-notifications';
import { registerAndroidPushDevice, unregisterAndroidPushDevice } from '@/lib/push-device';
import { useAuth } from '@/lib/auth';

export function usePushSetup() {
  const session = useAuth((state) => state.session);
  const loggingOut = useAuth((state) => state.loggingOut);
  const client = useQueryClient();

  useEffect(() => {
    if (
      !session ||
      loggingOut ||
      process.env.EXPO_PUBLIC_PUSH_ENABLED !== 'true' ||
      !Device.isDevice ||
      Platform.OS !== 'android' ||
      isRunningInExpoGo() ||
      Constants.executionEnvironment === ExecutionEnvironment.StoreClient
    )
      return;

    const activeSession = session;
    let cancelled = false;
    let refreshing = false;
    const subscriptions: EventSubscription[] = [];
    let appStateSubscription: ReturnType<typeof AppState.addEventListener> | undefined;
    const isCurrentSession = () =>
      !cancelled &&
      !useAuth.getState().loggingOut &&
      useAuth.getState().session?.token === activeSession.token;

    async function setup() {
      const notifications = await import('expo-notifications');
      if (!isCurrentSession()) return;
      notifications.setNotificationHandler({
        handleNotification: async (notification) => {
          const data = notification.request.content.data ?? {};
          const matchesCooperative =
            typeof data.coop_id !== 'string' || data.coop_id === activeSession.user.coop_id;
          const matchesUser =
            typeof data.user_id !== 'string' || data.user_id === activeSession.user.id;
          const show = isCurrentSession() && matchesCooperative && matchesUser;
          return {
            shouldShowBanner: show,
            shouldShowList: show,
            shouldPlaySound: show,
            shouldSetBadge: false,
          };
        },
      });
      const refresh = () => {
        if (!isCurrentSession()) return;
        for (const key of [
          'rooms',
          'dashboard/overview',
          'room-readings',
          'batches',
          'approvals',
          'activity',
          'notifications',
        ])
          void client.invalidateQueries({ queryKey: [key] });
      };
      const openNotification = (response: NotificationResponse) => {
        if (!isCurrentSession()) return;
        const data = response.notification.request.content.data ?? {};
        if (typeof data.coop_id === 'string' && data.coop_id !== activeSession.user.coop_id) {
          void notifications.clearLastNotificationResponseAsync().catch(() => undefined);
          return;
        }
        if (typeof data.user_id === 'string' && data.user_id !== activeSession.user.id) {
          void notifications.clearLastNotificationResponseAsync().catch(() => undefined);
          return;
        }
        refresh();
        if (data.type === 'push_test') {
          router.push('/(app)/profil');
        } else if (
          data.type === 'temperature_alert' &&
          activeSession.user.role === 'MANAGER' &&
          typeof data.room_id === 'string' &&
          /^[a-zA-Z0-9_-]{1,128}$/.test(data.room_id)
        ) {
          router.push({ pathname: '/room/[id]', params: { id: data.room_id } });
        } else if (data.type === 'temperature_alert' || activeSession.user.role === 'STAFF') {
          router.push('/(app)');
        } else {
          router.push('/(app)/persetujuan');
        }
        void notifications.clearLastNotificationResponseAsync().catch(() => undefined);
      };
      subscriptions.push(notifications.addNotificationResponseReceivedListener(openNotification));
      subscriptions.push(notifications.addNotificationReceivedListener(refresh));
      const last = await notifications.getLastNotificationResponseAsync();
      if (last && isCurrentSession()) openNotification(last);
      if (!isCurrentSession()) return;

      await notifications.setNotificationChannelAsync('default', {
        name: 'Peringatan SegarLaut',
        importance: notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      });
      if (!isCurrentSession()) return;
      const registerNativeToken = async (native: DevicePushToken) => {
        if (native.type !== 'android' || typeof native.data !== 'string' || !isCurrentSession())
          return;
        const permission = await notifications.getPermissionsAsync();
        if (!permission.granted || !isCurrentSession()) return;
        await registerAndroidPushDevice(native.data, activeSession, isCurrentSession);
      };
      // Use the token supplied by the listener; calling getDevicePushTokenAsync
      // from inside this listener can trigger the listener again.
      subscriptions.push(
        notifications.addPushTokenListener((native) => {
          void registerNativeToken(native).catch(() => {
            if (isCurrentSession()) console.warn('Pembaruan token FCM Android gagal.');
          });
        }),
      );

      const refreshRegistration = async (requestPermission: boolean) => {
        if (!isCurrentSession() || refreshing) return;
        refreshing = true;
        try {
          const existing = await notifications.getPermissionsAsync();
          const permission =
            !existing.granted && requestPermission
              ? await notifications.requestPermissionsAsync()
              : existing;
          if (!isCurrentSession()) return;
          if (!permission.granted) {
            await unregisterAndroidPushDevice(activeSession);
            return;
          }
          await registerNativeToken(await notifications.getDevicePushTokenAsync());
        } finally {
          refreshing = false;
        }
      };
      if (!isCurrentSession()) return;
      appStateSubscription = AppState.addEventListener('change', (state) => {
        if (state === 'active')
          void refreshRegistration(false).catch(() => {
            if (isCurrentSession()) console.warn('Pendaftaran ulang notifikasi belum berhasil.');
          });
      });
      await refreshRegistration(true);
    }

    void setup().catch(() => {
      if (!cancelled)
        console.warn(
          'Pendaftaran push Android gagal. Periksa izin notifikasi, google-services.json, dan koneksi backend.',
        );
    });
    return () => {
      cancelled = true;
      subscriptions.forEach((subscription) => subscription.remove());
      appStateSubscription?.remove();
    };
  }, [session, loggingOut, client]);
}
