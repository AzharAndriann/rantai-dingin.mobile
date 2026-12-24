import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useBatchModule } from '@/api/batch';
import {
  BATCH_STATUS_LABELS,
  STOCK_SORT_LABELS,
  DEFAULT_STOCK_FILTERS,
  type Batch,
} from '@/api/batch/types';
import { Screen } from '@/components/Screen';
import { BatchCard } from '@/components/BatchCard';
import { BatchFilters } from '@/components/BatchFilters';
import { QueryFeedback } from '@/components/QueryFeedback';
import Pagination from '@/components/Pagination';
import { filterAndSortStock } from '@/lib/batchFilters';

export default function Batches() {
  const [filters, setFilters] = useState({ ...DEFAULT_STOCK_FILTERS });
  const [query, setQuery] = useState({ page: 1, page_size: 10 });
  const { useStockBatches, useStockFilterOptions } = useBatchModule();
  const focused = usePathname() === '/batch';
  const list = useStockBatches(filters, focused);
  const options = useStockFilterOptions(focused);
  const listRef = useRef<FlatList<Batch>>(null);
  const filtered = useMemo(
    () => filterAndSortStock(list.data ?? [], filters),
    [list.data, filters],
  );
  const totalPage = Math.ceil(filtered.length / query.page_size);
  const page = Math.min(query.page, Math.max(1, totalPage));
  const meta = { total: filtered.length, total_page: totalPage, page, page_size: query.page_size };
  const rows = filtered.slice((page - 1) * query.page_size, page * query.page_size);
  const room = options.data?.rooms.find((item) => item.id === filters.roomId)?.name;
  const species = options.data?.species.find((item) => item.id === filters.speciesId)?.name;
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
        ref={listRef}
        data={rows}
        keyExtractor={(batch) => batch.id}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="p-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching}
            onRefresh={() => {
              void list.refetch();
              void options.refetch();
            }}
          />
        }
        renderItem={({ item }) => (
          <BatchCard
            batch={item}
            onDetail={(batch) => router.push('/batch/detail/' + encodeURIComponent(batch.id))}
          />
        )}
        ListHeaderComponent={
          <View>
            <BatchFilters
              rooms={options.data?.rooms ?? []}
              species={options.data?.species ?? []}
              loading={options.isPending}
              error={options.error}
              retry={options.refetch}
              onApply={(next) => {
                setFilters(next);
                setQuery((current) => ({ ...current, page: 1 }));
                listRef.current?.scrollToOffset({ offset: 0, animated: false });
              }}
            />
            <Text className="mb-3 text-sm text-slate-600">
              Filter aktif:{' '}
              {filters.status === 'ALL' ? 'Semua status' : BATCH_STATUS_LABELS[filters.status]}
              {filters.search ? ' · Cari: ' + filters.search : ''}
              {filters.roomId ? ' · Ruang: ' + (room ?? filters.roomId) : ''}
              {filters.speciesId ? ' · Ikan: ' + (species ?? filters.speciesId) : ''}
              {' · ' + STOCK_SORT_LABELS[filters.sort]}
            </Text>
            {list.isFetching && list.data && (
              <Text className="mb-3 text-slate-500">Memperbarui daftar batch…</Text>
            )}
            {list.error && list.data && (
              <View className="mb-3 gap-2">
                <Text accessibilityRole="alert" className="text-red-600">
                  Pembaruan gagal: {list.error.message} Hasil berikut berasal dari pemuatan terakhir
                  yang lengkap.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void list.refetch();
                  }}
                >
                  <Text className="font-semibold text-sky-700">Perbarui lagi</Text>
                </Pressable>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <QueryFeedback
            loading={list.isPending}
            error={list.error}
            empty="Tidak ada batch yang sesuai pencarian dan filter. Ubah filter atau tekan Reset."
            retry={list.refetch}
          />
        }
        ListFooterComponent={
          list.data ? (
            <Pagination
              meta={meta}
              query={{ ...query, page }}
              setQuery={(next) => {
                setQuery(next);
                listRef.current?.scrollToOffset({ offset: 0, animated: true });
              }}
            />
          ) : undefined
        }
      />
    </Screen>
  );
}
