import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useBuyerModule } from '@/api/buyer';
import type { BuyerQuery } from '@/api/buyer/types';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton, ListSearch } from '@/components/FeatureControls';
import { ConfirmAction } from '@/components/ConfirmAction';
import { QueryFeedback } from '@/components/QueryFeedback';
import Pagination from '@/components/Pagination';
import { rupiah } from '@/lib/format';
export default function Buyers() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const [query, setQuery] = useState<BuyerQuery>({ page: 1, page_size: 20 });
  const { useListBuyers, useDeleteBuyer, useSpeciesOptions } = useBuyerModule();
  const list = useListBuyers(query);
  const remove = useDeleteBuyer();
  const species = useSpeciesOptions();
  const names = new Map(species.data?.map((item) => [item.id, item.name]) ?? []);
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      title="Pembeli"
      subtitle="Kontak dan minat pembeli koperasi"
      action={<FeatureButton label="+ Pembeli" onPress={() => router.push('/buyer/create')} />}
    >
      <ListSearch
        placeholder="Cari nama, kontak, atau channel pembeli"
        onSearch={(search) =>
          setQuery((current) => ({ ...current, page: 1, search: search || undefined }))
        }
      />
      <FeatureButton
        label={list.isFetching ? 'Memperbarui…' : 'Perbarui'}
        disabled={list.isFetching}
        onPress={() => {
          void list.refetch();
          void species.refetch();
        }}
      />
      {list.error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {list.error.message}
        </Text>
      )}
      {list.data?.data.map((item) => (
        <View key={item.id} className="gap-3 rounded-2xl bg-white p-5">
          <Text className="text-lg font-bold text-slate-900">{item.name}</Text>
          <Text className="text-slate-600">
            {item.channel} · {item.contact}
          </Text>
          <Text className="font-semibold text-[#19624c]">
            {item.offered_price_per_kg === null
              ? 'Harga belum ditentukan'
              : rupiah(item.offered_price_per_kg) + '/kg'}
          </Text>
          <Text className="leading-6 text-slate-500">
            Minat:{' '}
            {item.interested_species.map((id) => names.get(id) ?? id).join(', ') ||
              'Belum ditentukan'}
          </Text>
          <View className="flex-row flex-wrap gap-3">
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/buyer/update/' + encodeURIComponent(item.id))}
            >
              <Text className="py-3 font-semibold text-[#19624c]">Ubah pembeli</Text>
            </Pressable>
            <ConfirmAction
              label="Hapus pembeli"
              description={
                'Hapus ' +
                item.name +
                '? Pembeli dengan penawaran atau referensi aktif dapat ditolak backend.'
              }
              disabled={remove.isPending}
              refresh={list.refetch}
              execute={async () => {
                await remove.mutateAsync(item.id);
                setQuery((current) => ({ ...current, page: 1 }));
              }}
            />
          </View>
        </View>
      ))}
      {!list.data?.data.length && (
        <QueryFeedback
          loading={list.isPending}
          error={list.error}
          empty="Tidak ada pembeli sesuai pencarian."
          retry={list.refetch}
        />
      )}
      {list.data && <Pagination meta={list.data.meta} query={query} setQuery={setQuery} />}
    </FeaturePage>
  );
}
