import { FlatList, Pressable, RefreshControl, Text } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { QueryFeedback } from '@/components/QueryFeedback';
import { useBuyerModule } from '@/api/buyer';
import { useState } from 'react';
import { BuyerQuery } from '@/api/buyer/types';
import { BuyerCard } from '@/components/BuyerCard';
import Pagination from '@/components/Pagination';

export default function Buyers() {
//   const query = useBatches();
//   const batches = query.data?.pages.flat() ?? [];

  const [query, setQuery] = useState<BuyerQuery>({ page: 1, page_size: 10 });

  const {useListBuyers, useDeleteBuyer} = useBuyerModule();
  const {mutate, isPending} = useDeleteBuyer();
  const {data, isLoading, isRefetching, refetch, isError, error} = useListBuyers(query);

  return (
    <Screen
      title="Buyers"
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tambah buyer"
          className="rounded-xl bg-sky-600 px-3 py-3"
          onPress={() => router.push('/buyer/create')}
        >
          <Text className="font-semibold text-white">+ Tambah Buyer</Text>
        </Pressable>
      }
    >
      <FlatList
        data={data?.data}
        keyExtractor={(batch) => batch.id}
        contentContainerClassName="p-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={isLoading || isRefetching || isPending}
            onRefresh={() => {
              void refetch();
            }}
          />
        }
        renderItem={({ item }) => <BuyerCard buyer={item} onUpdate={(b) => router.push(`/buyer/update/${b.id}`)} onDelete={(b) => mutate(b.id)} />}
        ListHeaderComponent={
          isError? (
            <Text className="mb-3 text-red-600">Pembaruan gagal: {error?.message}</Text>
          ) : undefined
        }
        ListEmptyComponent={
          <QueryFeedback
            loading={isLoading || isRefetching || isPending}
            error={error}
            empty="Belum ada buyer dalam penyimpanan."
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
