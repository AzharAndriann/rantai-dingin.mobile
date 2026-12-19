import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import type { EventSubscription } from 'expo-notifications';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export function usePushSetup() {
  const token = useAuth((state) => state.session?.token);
  const client = useQueryClient();

  useEffect(() => {
    if (
      !token ||
      process.env.EXPO_PUBLIC_PUSH_ENABLED !== 'true' ||
      !Device.isDevice ||
      Platform.OS === 'web' ||
      Constants.executionEnvironment === ExecutionEnvironment.StoreClient
    )
      return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;

    let cancelled = false;
    const subscriptions: EventSubscription[] = [];
    const isCurrentSession = () => !cancelled && useAuth.getState().session?.token === token;

    async function setup() {
      const notifications = await import('expo-notifications');
      if (!isCurrentSession()) return;
      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      const refresh = () => {
        void client.invalidateQueries({ queryKey: ['approvals'] });
      };
      const openApprovals = () => {
        if (!isCurrentSession()) return;
        refresh();
        router.push('/(app)/persetujuan');
        void notifications.clearLastNotificationResponseAsync();
      };
      subscriptions.push(notifications.addNotificationResponseReceivedListener(openApprovals));
      subscriptions.push(notifications.addNotificationReceivedListener(refresh));
      const last = await notifications.getLastNotificationResponseAsync();
      if (last && isCurrentSession()) openApprovals();

      if (Platform.OS === 'android')
        await notifications.setNotificationChannelAsync('default', {
          name: 'Peringatan SegarLaut',
          importance: notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
        });
      if (!isCurrentSession()) return;
      const existing = await notifications.getPermissionsAsync();
      const permission = existing.granted
        ? existing
        : await notifications.requestPermissionsAsync();
      if (!permission.granted || !isCurrentSession()) return;

      const register = async () => {
        const result = await notifications.getExpoPushTokenAsync({ projectId });
        if (!isCurrentSession()) return;
        await api('/api/auth/device-token', {
          method: 'POST',
          body: JSON.stringify({ token: result.data }),
        });
      };
      await register();
      if (isCurrentSession())
        subscriptions.push(
          notifications.addPushTokenListener(() => {
            void register().catch(() =>
              console.warn('Pembaruan token notifikasi SegarLaut gagal.'),
            );
          }),
        );
    }

    void setup().catch(() => {
      if (!cancelled)
        console.warn(
          'Pendaftaran notifikasi SegarLaut gagal. Periksa konfigurasi EAS, FCM, dan backend.',
        );
    });
    return () => {
      cancelled = true;
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [token, client]);
}
