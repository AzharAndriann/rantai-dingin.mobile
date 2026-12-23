import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { Redirect, router, usePathname } from 'expo-router';
import { useActivityModule } from '@/api/activity';
import { ACTOR_LABELS, EMPTY_ACTIVITY_FILTERS } from '@/api/activity/types';
import { ActivityFilters } from '@/components/ActivityFilters';
import { Screen } from '@/components/Screen';
import { QueryFeedback } from '@/components/QueryFeedback';
import Pagination from '@/components/Pagination';
import { filterActivities } from '@/lib/activityFilters';
import { useAuth } from '@/lib/auth';
import { displayDateTime } from '@/components/DetailSection';

export default function Activities() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const [filters, setFilters] = useState({ ...EMPTY_ACTIVITY_FILTERS });
  const [query, setQuery] = useState({ page: 1, page_size: 20 });
  const { useListActivities, rememberActivity } = useActivityModule();
  const list = useListActivities(filters.search, usePathname() === '/aktivitas');
  const filtered = useMemo(() => filterActivities(list.data ?? [], filters), [list.data, filters]);
  const totalPage = Math.ceil(filtered.length / query.page_size);
  const page = Math.min(query.page, Math.max(1, totalPage));
  const rows = filtered.slice((page - 1) * query.page_size, page * query.page_size);
  const meta = { total: filtered.length, total_page: totalPage, page, page_size: query.page_size };
  if (!manager) return <Redirect href="/" />;
  return (
    <Screen title="Aktivitas" subtitle="Jejak keputusan dan perubahan koperasi">
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="p-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching}
            onRefresh={() => {
              void list.refetch();
            }}
          />
        }
        ListHeaderComponent={
          <View>
            <ActivityFilters
              onApply={(next) => {
                setFilters(next);
                setQuery((current) => ({ ...current, page: 1 }));
              }}
            />
            {list.isFetching && list.data && (
              <Text className="mb-3 text-slate-500">
                Memperbarui seluruh riwayat hasil pencarian…
              </Text>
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
            {list.data && (
              <Text className="mb-3 text-sm text-slate-500">
                {filtered.length} aktivitas cocok · {list.data.length} aktivitas dimuat · tanggal
                mengikuti WIB
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Detail aktivitas ' + item.action}
            onPress={() => {
              rememberActivity(item);
              router.push('/activity/detail/' + encodeURIComponent(item.id));
            }}
            className="mb-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <Text className="text-xs font-semibold text-sky-700">
              {ACTOR_LABELS[item.actor_type]} · {displayDateTime(item.created_at)}
            </Text>
            <Text className="mt-2 font-semibold text-slate-900">{item.action}</Text>
            {item.reason && (
              <Text numberOfLines={3} className="mt-2 leading-6 text-slate-600">
                {item.reason}
              </Text>
            )}
            <Text className="mt-3 text-sm font-semibold text-sky-700">
              Lihat alasan, input, dan output →
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <QueryFeedback
            loading={list.isPending}
            error={list.error}
            empty="Tidak ada aktivitas yang sesuai filter."
            retry={list.refetch}
          />
        }
        ListFooterComponent={
          list.data ? (
            <Pagination meta={meta} query={{ ...query, page }} setQuery={setQuery} />
          ) : undefined
        }
      />
    </Screen>
  );
}
