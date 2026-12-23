import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect, usePathname } from 'expo-router';
import { useApprovalModule } from '@/api/approval';
import {
  APPROVAL_STATUS_LABELS,
  type ApprovalQuery,
  type ApprovalStatus,
} from '@/api/approval/types';
import { Screen } from '@/components/Screen';
import { ApprovalCard } from '@/components/ApprovalCard';
import { QueryFeedback } from '@/components/QueryFeedback';
import Pagination from '@/components/Pagination';

export default function Approvals() {
  const [status, setStatus] = useState<ApprovalStatus | 'ALL'>('PENDING');
  const [query, setQuery] = useState<ApprovalQuery>({ page: 1, page_size: 20, search: 'PENDING' });
  const { useListApprovals } = useApprovalModule();
  const list = useListApprovals(query, usePathname() === '/persetujuan');
  useFocusEffect(
    useCallback(() => {
      setQuery((current) => (current.page === 1 ? current : { ...current, page: 1 }));
    }, []),
  );
  const options = [['ALL', 'Semua'], ...Object.entries(APPROVAL_STATUS_LABELS)] as [
    ApprovalStatus | 'ALL',
    string,
  ][];
  return (
    <Screen title="Persetujuan" subtitle="Tinjau usulan, keputusan, dan hasil eksekusi">
      <FlatList
        data={list.data?.data ?? []}
        keyExtractor={(item) => item.id}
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
          <View className="mb-4 gap-3">
            <View className="flex-row flex-wrap gap-2">
              {options.map(([value, label]) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: status === value }}
                  className={
                    'rounded-full px-3 py-2 ' + (status === value ? 'bg-sky-600' : 'bg-white')
                  }
                  onPress={() => {
                    setStatus(value);
                    setQuery((current) => ({
                      ...current,
                      page: 1,
                      search: value === 'ALL' ? undefined : value,
                    }));
                  }}
                >
                  <Text
                    className={status === value ? 'font-semibold text-white' : 'text-slate-700'}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {list.error && list.data && (
              <Text accessibilityRole="alert" className="text-red-600">
                Pembaruan gagal: {list.error.message}
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => <ApprovalCard item={item} />}
        ListEmptyComponent={
          <QueryFeedback
            loading={list.isPending}
            error={list.error}
            empty="Tidak ada usulan untuk status yang dipilih."
            retry={list.refetch}
          />
        }
        ListFooterComponent={
          list.data ? (
            <Pagination meta={list.data.meta} query={query} setQuery={setQuery} />
          ) : undefined
        }
      />
    </Screen>
  );
}
