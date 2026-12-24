import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useUnreadCount } from '@/hooks/useApi';

export function NotificationBell() {
  const query = useUnreadCount();
  const unread = query.data ?? 0;
  const label = query.isPending
    ? 'Memuat jumlah notifikasi'
    : query.isError
      ? 'Jumlah notifikasi gagal dimuat. Buka halaman notifikasi.'
      : `Buka notifikasi, ${unread} belum dibaca`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push('/notifications')}
      className="min-h-11 min-w-11 items-center justify-center rounded-xl px-2"
    >
      <Text>
        🔔
        {query.isPending
          ? ' …'
          : query.isError
            ? ' !'
            : unread > 0
              ? ` ${unread > 99 ? '99+' : unread}`
              : ''}
      </Text>
    </Pressable>
  );
}
