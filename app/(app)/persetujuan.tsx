import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
        showsVerticalScrollIndicator={false}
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
            <View className="rounded-3xl border border-slate-200 bg-white p-4">
              <View className="mb-3 flex-row items-center gap-2">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-sky-50">
                  <Ionicons name="funnel-outline" size={18} color="#0369A1" />
                </View>
                <Text className="text-base font-bold text-slate-900">Status usulan</Text>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {options.map(([value, label]) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: status === value }}
                    className={
                      'flex-row items-center gap-1.5 rounded-full border px-4 py-2 ' +
                      (status === value
                        ? 'border-sky-600 bg-sky-600'
                        : 'border-slate-200 bg-slate-50 active:bg-slate-100')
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
                    {status === value && <Ionicons name="checkmark" size={14} color="white" />}
                    <Text
                      className={status === value ? 'font-semibold text-white' : 'text-slate-700'}
                    >
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {list.error && list.data && (
              <View className="flex-row items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4">
                <Ionicons name="alert-circle-outline" size={20} color="#DC2626" />
                <Text accessibilityRole="alert" className="flex-1 text-sm leading-5 text-red-700">
                  Pembaruan gagal: {list.error.message}
                </Text>
              </View>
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
