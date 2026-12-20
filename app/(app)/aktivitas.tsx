import { FlatList, RefreshControl, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { QueryFeedback } from '@/components/QueryFeedback';
import { ListFooter } from '@/components/ListFooter';
import { useActivity } from '@/hooks/useApi';
import { useAuth } from '@/lib/auth';
import { relativeTime } from '@/lib/format';

const actors = { AGENT: 'Agen', USER: 'Pengguna', SYSTEM: 'Sistem' };

export default function Activities() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const query = useActivity(manager);
  const activities = query.data?.pages.flat() ?? [];
  return (
    <Screen title="Aktivitas" subtitle="Jejak keputusan dan perubahan koperasi">
      {manager ? (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          contentContainerClassName="p-4 pb-8"
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching && !query.isFetchingNextPage}
              onRefresh={() => {
                void query.refetch();
              }}
            />
          }
          renderItem={({ item }) => (
            <View className="mb-3 rounded-2xl border border-slate-200 bg-white p-4">
              <Text className="text-xs font-semibold text-sky-700">
                {actors[item.actor_type]} · {relativeTime(item.created_at)}
              </Text>
              <Text className="mt-2 font-semibold text-slate-900">{item.action}</Text>
              {item.reason && <Text className="mt-2 leading-6 text-slate-600">{item.reason}</Text>}
            </View>
          )}
          ListHeaderComponent={
            query.error && activities.length ? (
              <Text className="mb-3 text-red-600">Pembaruan gagal: {query.error.message}</Text>
            ) : undefined
          }
          ListEmptyComponent={
            <QueryFeedback
              loading={query.isPending}
              error={query.error}
              empty="Belum ada aktivitas."
              retry={query.refetch}
            />
          }
          ListFooterComponent={
            <ListFooter
              hasMore={query.hasNextPage}
              pending={query.isFetchingNextPage}
              onMore={query.fetchNextPage}
            />
          }
        />
      ) : (
        <View className="p-8">
          <Text className="text-center text-slate-500">
            Riwayat aktivitas hanya tersedia untuk manajer.
          </Text>
        </View>
      )}
    </Screen>
  );
}
