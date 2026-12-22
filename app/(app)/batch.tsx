import { FlatList, Pressable, RefreshControl, Text } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { BatchCard } from '@/components/BatchCard';
import { QueryFeedback } from '@/components/QueryFeedback';
import { ListFooter } from '@/components/ListFooter';
import { useBatches } from '@/hooks/useApi';
import { BatchQuery } from '@/api/batch/types';
import { useState } from 'react';
import { useBatchModule } from '@/api/batch';
import Pagination from '@/components/Pagination';

export default function Batches() {
  // const query = useBatches();
  // const batches = query.data?.pages.flat() ?? [];

  const [query, setQuery] = useState<BatchQuery>({ page: 1, page_size: 10, search: null });
  const { useListBatches } = useBatchModule();
  const {data, isLoading, isRefetching, refetch, isError, error} = useListBatches(query);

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
        data={data?.data}
        keyExtractor={(batch) => batch.id}
        contentContainerClassName="p-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={isLoading || isRefetching}
            onRefresh={() => {
              void refetch();
            }}
          />
        }
        renderItem={({ item }) => <BatchCard batch={item} onDetail={(batch) => router.push(`/batch/detail/${batch.id}`)} />}
        ListHeaderComponent={
          isError? (
            <Text className="mb-3 text-red-600">Pembaruan gagal: {error?.message}</Text>
          ) : undefined
        }
        ListEmptyComponent={
          <QueryFeedback
            loading={isLoading || isRefetching }
            error={error}
            empty="Belum ada batch dalam penyimpanan."
            retry={refetch}
          />
        }
        ListFooterComponent={
         <Pagination meta={data?.meta} setQuery={setQuery} query={query} />
        }
      />
    </Screen>
  );
}
