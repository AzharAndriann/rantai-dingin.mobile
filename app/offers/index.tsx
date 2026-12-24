import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { Text, Pressable, View } from 'react-native';
import { useOfferModule } from '@/api/offer';
import { useAuth } from '@/lib/auth';
import type { ApiQuery } from '@/api/base';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton, ListSearch } from '@/components/FeatureControls';
import { QueryFeedback } from '@/components/QueryFeedback';
import Pagination from '@/components/Pagination';
import { displayDateTime } from '@/components/DetailSection';
import { rupiah } from '@/lib/format';
export default function Offers() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const [query, setQuery] = useState<ApiQuery>({ page: 1, page_size: 20 });
  const { useList } = useOfferModule();
  const list = useList(query);
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      title="Penawaran"
      subtitle="Draf dan riwayat penawaran kepada pembeli"
      action={<FeatureButton label="+ Draf" onPress={() => router.push('/offers/new')} />}
    >
      <ListSearch
        placeholder="Cari pembeli, kode batch, atau pesan"
        statuses={['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED']}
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
          onPress={() => router.push('/offers/' + encodeURIComponent(item.id))}
          className="gap-2 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <View className="flex-row flex-wrap justify-between gap-2">
            <Text className="font-bold text-slate-900">{item.buyer.name}</Text>
            <Text className="font-semibold text-[#19624c]">{item.status}</Text>
          </View>
          <Text className="text-slate-600">
            {rupiah(item.price_per_kg)}/kg · {displayDateTime(item.created_at)}
          </Text>
          <Text numberOfLines={2} className="leading-6 text-slate-500">
            {item.message}
          </Text>
          <Text className="font-semibold text-[#19624c]">Lihat detail →</Text>
        </Pressable>
      ))}
      {!list.data?.data.length && (
        <QueryFeedback
          loading={list.isPending}
          error={list.error}
          empty="Tidak ada penawaran sesuai pencarian."
          retry={list.refetch}
        />
      )}
      {list.data && <Pagination query={query} setQuery={setQuery} meta={list.data.meta} />}
    </FeaturePage>
  );
}
