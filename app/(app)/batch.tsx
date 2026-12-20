import { FlatList, Pressable, RefreshControl, Text } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { BatchCard } from '@/components/BatchCard';
import { QueryFeedback } from '@/components/QueryFeedback';
import { ListFooter } from '@/components/ListFooter';
import { useBatches } from '@/hooks/useApi';

export default function Batches() {
  const query = useBatches();
  const batches = query.data?.pages.flat() ?? [];
  return (
    <Screen
      title="Batch Ikan"
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tambah batch ikan"
          className="rounded-xl bg-sky-600 px-3 py-3"
          onPress={() => router.push('/batch/new')}
        >
          <Text className="font-semibold text-white">+ Batch</Text>
        </Pressable>
      }
    >
      <FlatList
        data={batches}
        keyExtractor={(batch) => batch.id}
        contentContainerClassName="p-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => {
              void query.refetch();
            }}
          />
        }
        renderItem={({ item }) => <BatchCard batch={item} />}
        ListHeaderComponent={
          query.error && batches.length ? (
            <Text className="mb-3 text-red-600">Pembaruan gagal: {query.error.message}</Text>
          ) : undefined
        }
        ListEmptyComponent={
          <QueryFeedback
            loading={query.isPending}
            error={query.error}
            empty="Belum ada batch dalam penyimpanan."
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
    </Screen>
  );
}
