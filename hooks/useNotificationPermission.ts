import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { pushTestUnavailableReason } from '@/lib/push-test';
import { logPushFailure } from '@/lib/push-diagnostics';

type PermissionStatus = 'loading' | 'granted' | 'denied' | 'unavailable' | 'error';
export function useNotificationPermission() {
  const reason = pushTestUnavailableReason();
  const [settingsError, setSettingsError] = useState<string>();
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['device/notification-permission'],
    enabled: !reason,
    retry: false,
    staleTime: 0,
    queryFn: async () => {
      try {
        const notifications = await import('expo-notifications');
        return await notifications.getPermissionsAsync();
      } catch (failure) {
        logPushFailure('Pemeriksaan izin notifikasi gagal', failure);
        throw new Error('Izin notifikasi belum dapat diperiksa. Coba lagi.');
      }
    },
  });
  useEffect(() => {
    if (reason) return;
    const listener = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refetch();
    });
    return () => listener.remove();
  }, [reason, refetch]);
  const refresh = useCallback(async () => {
    setSettingsError(undefined);
    await refetch();
  }, [refetch]);
  const openSettings = useCallback(async () => {
    setSettingsError(undefined);
    try {
      await Linking.openSettings();
    } catch {
      setSettingsError('Pengaturan Android belum dapat dibuka.');
    }
  }, []);
  const status: PermissionStatus = reason
    ? 'unavailable'
    : settingsError || error
      ? 'error'
      : isPending
        ? 'loading'
        : data?.granted
          ? 'granted'
          : 'denied';
  return { status, message: reason ?? settingsError ?? error?.message, refresh, openSettings };
}
