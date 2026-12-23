import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useUnreadCount } from '@/hooks/useApi';

export function NotificationBell() {
  const { data: unread = 0 } = useUnreadCount();
  return (
    <Pressable onPress={() => router.push('/notifications')} style={{ padding: 8 }}>
      <Text>🔔{unread > 0 ? ` ${unread > 99 ? '99+' : unread}` : ''}</Text>
    </Pressable>
  );
}