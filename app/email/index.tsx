import { useState } from 'react';
import { Text, Pressable } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useDeliveryModule } from '@/api/delivery';
import type { ApiQuery } from '@/api/base';
import { useAuth } from '@/lib/auth';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton, ListSearch } from '@/components/FeatureControls';
import { QueryFeedback } from '@/components/QueryFeedback';
import Pagination from '@/components/Pagination';
import { displayDateTime } from '@/components/DetailSection';
export default function Deliveries() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const [query, setQuery] = useState<ApiQuery>({ page: 1, page_size: 20 });
  const { useList } = useDeliveryModule();
  const list = useList(query);
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      title="Pengiriman email"
      subtitle="ACCEPTED berarti penyedia menerima permintaan, bukan bukti email dibaca atau diterima pembeli."
    >
      <ListSearch
        placeholder="Cari subjek, penerima, atau ID penawaran"
        statuses={['QUEUED', 'SENDING', 'ACCEPTED', 'FAILED', 'REVIEW_REQUIRED', 'CANCELLED']}
        onSearch={(search) =>
          setQuery((current) => ({ ...current, page: 1, search: search || undefined }))
        }
      />
      <FeatureButton
        label={list.isFetching ? 'Memperbarui…' : 'Perbarui'}
        disabled={list.isFetching}
        onPress={() => {
          void list.refetch();
        }}
      />
      {list.error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {list.error.message}
        </Text>
      )}
      {list.data?.data.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          className="gap-2 rounded-2xl bg-white p-5"
          onPress={() => router.push('/email/' + encodeURIComponent(item.id))}
        >
          <Text className="font-semibold text-[#19624c]">
            {item.status} · {item.attempts} percobaan
          </Text>
          <Text className="font-bold text-slate-900">{item.subject}</Text>
          <Text className="text-slate-600">{item.recipient}</Text>
          <Text className="text-xs text-slate-500">{displayDateTime(item.updated_at)}</Text>
        </Pressable>
      ))}
      {!list.data?.data.length && (
        <QueryFeedback
          loading={list.isPending}
          error={list.error}
          empty="Tidak ada pengiriman sesuai pencarian."
          retry={list.refetch}
        />
      )}
      {list.data && <Pagination query={query} setQuery={setQuery} meta={list.data.meta} />}
    </FeaturePage>
  );
}
