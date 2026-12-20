import { FlatList, RefreshControl, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { ApprovalCard } from '@/components/ApprovalCard';
import { QueryFeedback } from '@/components/QueryFeedback';
import { ListFooter } from '@/components/ListFooter';
import { useApprovals } from '@/hooks/useApi';

export default function Approvals() {
  const query = useApprovals();
  const approvals = query.data?.pages.flat() ?? [];
  return (
    <Screen title="Persetujuan" subtitle="Usulan yang menunggu keputusan manajer">
      <FlatList
        data={approvals}
        keyExtractor={(item) => item.id}
        contentContainerClassName="p-4 pb-8"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => {
              void query.refetch();
            }}
          />
        }
        renderItem={({ item }) => <ApprovalCard item={item} />}
        ListHeaderComponent={
          query.error && approvals.length ? (
            <Text className="mb-3 text-red-600">Pembaruan gagal: {query.error.message}</Text>
          ) : undefined
        }
        ListEmptyComponent={
          <QueryFeedback
            loading={query.isPending}
            error={query.error}
            empty="Tidak ada usulan yang menunggu persetujuan."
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
