import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadCount,
} from '@/hooks/useApi';

export default function NotificationsScreen() {
  const list = useNotifications();
  const { data: unread = 0 } = useUnreadCount();
  const markOne = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const items = list.data?.pages.flat() ?? [];
  const actionError = markOne.error ?? markAll.error;

  if (list.isPending) return <ActivityIndicator style={styles.center} />;

  if (list.isError && !list.data) {
    return (
      <Pressable style={styles.center} onPress={() => list.refetch()}>
        <Text>Gagal memuat notifikasi. Ketuk untuk coba lagi.</Text>
        <Text style={styles.error}>{list.error.message}</Text>
      </Pressable>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.bold}>{unread} belum dibaca</Text>
        <Pressable disabled={unread === 0 || markAll.isPending} onPress={() => markAll.mutate()}>
          <Text style={[styles.link, unread === 0 && styles.disabled]}>Tandai semua dibaca</Text>
        </Pressable>
      </View>

      {actionError ? (
        <Text style={styles.error}>Gagal menandai: {actionError.message}</Text>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        refreshing={list.isRefetching}
        onRefresh={() => list.refetch()}
        onEndReached={() => {
        if (list.hasNextPage && !list.isFetching) list.fetchNextPage();
        }}
        onEndReachedThreshold={0.3}
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator /> : undefined}
        ListEmptyComponent={<Text style={styles.empty}>Belum ada notifikasi.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.item, !item.read_at && styles.unread]}
            disabled={!!item.read_at || markOne.isPending}
            onPress={() => markOne.mutate(item.id)}
          >
            <Text style={styles.bold}>{item.title}</Text>
            <Text>{item.body}</Text>
            <Text style={styles.date}>{new Date(item.created_at).toLocaleString('id-ID')}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  item: { padding: 16, gap: 4, borderBottomWidth: 1, borderColor: '#eee' },
  unread: { backgroundColor: '#eaf4ff' },
  bold: { fontWeight: '600' },
  link: { color: '#0a66c2' },
  disabled: { color: '#999' },
  date: { color: '#777', fontSize: 12 },
  empty: { textAlign: 'center', padding: 32, color: '#777' },
  error: { color: '#c00', paddingHorizontal: 16 },
});