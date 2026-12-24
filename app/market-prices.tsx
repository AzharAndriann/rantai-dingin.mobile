import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { useMarketPriceModule } from '@/api/market-price';
import type { MarketQuote } from '@/api/market-price/types';
import type { ApiQuery } from '@/api/base';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton, Field, ListSearch, SelectField } from '@/components/FeatureControls';
import { DetailItem, DetailSection, displayDateTime } from '@/components/DetailSection';
import { QueryFeedback } from '@/components/QueryFeedback';
import Pagination from '@/components/Pagination';
import { rupiah } from '@/lib/format';
function Quote({ item }: { item: MarketQuote }) {
  const [linkError, setLinkError] = useState(false);
  return (
    <View className="gap-2 rounded-xl border border-slate-200 bg-white p-4">
      <Text className="font-bold text-slate-900">{item.species_name}</Text>
      <Text className="text-xl font-bold text-[#19624c]">{rupiah(item.price_per_kg)}/kg</Text>
      <Text className="text-sm text-slate-600">
        {item.port} · {item.regency} · {item.province}
      </Text>
      <Text className="text-sm text-slate-500">Harga produsen · tanggal data {item.data_date}</Text>
      {item.is_stale && (
        <Text className="font-semibold text-amber-700">
          Data lama ({item.age_days} hari). Gunakan sebagai acuan dengan tanggal sumbernya.
        </Text>
      )}
      <FeatureButton
        label="Buka sumber harga"
        onPress={() => {
          if (!/^https:\/\//i.test(item.source_url)) {
            setLinkError(true);
            return;
          }
          void Linking.openURL(item.source_url).catch(() => setLinkError(true));
        }}
      />
      {linkError && <Text className="text-red-600">Sumber belum dapat dibuka.</Text>}
    </View>
  );
}
export default function MarketPrices() {
  const module = useMarketPriceModule();
  const [query, setQuery] = useState<ApiQuery>({ page: 1, page_size: 20 });
  const list = module.useList(query);
  const status = module.useStatus();
  const species = module.useSpeciesOptions();
  const [speciesId, setSpeciesId] = useState('');
  const [location, setLocation] = useState('');
  const [appliedLocation, setAppliedLocation] = useState('');
  const matches = module.useSpeciesPrices(speciesId, appliedLocation);
  return (
    <FeaturePage
      title="Harga pasar"
      subtitle="Acuan harga produsen KKP berdasarkan tanggal sumber, bukan harga transaksi realtime."
    >
      {status.data && (
        <DetailSection title={'Sinkronisasi: ' + status.data.status}>
          <DetailItem label="Tanggal data" value={status.data.data_date} />
          <DetailItem
            label="Berhasil diperbarui"
            value={displayDateTime(status.data.last_success_at)}
          />
          <DetailItem label="Sumber" value={status.data.source} />
          {!status.data.enabled && (
            <Text className="text-amber-700">Sinkronisasi otomatis belum aktif.</Text>
          )}
          {status.data.is_stale && (
            <Text className="text-amber-700">
              Data sumber belum tersedia atau sudah melewati batas usia.
            </Text>
          )}
          {status.data.error && <Text className="text-red-600">{status.data.error}</Text>}
        </DetailSection>
      )}
      {status.error && <Text className="text-red-600">{status.error.message}</Text>}
      <DetailSection title="Acuan per jenis ikan">
        <SelectField
          label="Jenis ikan"
          value={speciesId}
          onChange={setSpeciesId}
          choices={[
            { value: '', label: 'Pilih jenis ikan' },
            ...(species.data ?? []).map((item) => ({ value: item.id, label: item.name })),
          ]}
        />
        {species.error && (
          <>
            <Text className="text-red-600">{species.error.message}</Text>
            <FeatureButton
              label="Muat ulang jenis ikan"
              onPress={() => {
                void species.refetch();
              }}
            />
          </>
        )}
        <Field
          label="Lokasi pelabuhan/daerah (opsional)"
          value={location}
          onChangeText={setLocation}
          maxLength={120}
        />
        <FeatureButton
          label="Terapkan lokasi"
          onPress={() => setAppliedLocation(location.trim())}
        />
        {speciesId &&
          (!matches.data ? (
            <QueryFeedback
              loading={matches.isPending}
              error={matches.error}
              empty="Acuan belum tersedia."
              retry={matches.refetch}
            />
          ) : (
            <View className="gap-3">
              <Text className="font-semibold text-slate-700">
                Status data: {matches.data.status}
              </Text>
              {matches.data.warnings.map((message, index) => (
                <Text key={index} className="text-amber-700">
                  {message}
                </Text>
              ))}
              {matches.data.quotes.map((item) => (
                <View key={item.id} className="gap-1">
                  <Text className="text-xs text-slate-500">
                    {item.match_type === 'EXACT_NAME' ? 'Nama sesuai' : 'Kecocokan kelompok nama'}
                  </Text>
                  <Quote item={item} />
                </View>
              ))}
              {!matches.data.quotes.length && (
                <Text className="text-slate-500">
                  Tidak ada harga sumber yang cocok untuk pilihan ini.
                </Text>
              )}
              <Text className="leading-6 text-slate-600">
                Harga referensi master: {rupiah(matches.data.reference.price_per_kg)}/kg. Ini bukan
                harga pasar KKP.
              </Text>
            </View>
          ))}
      </DetailSection>
      <ListSearch
        placeholder="Cari ikan, pelabuhan, atau daerah"
        onSearch={(search) =>
          setQuery((current) => ({ ...current, page: 1, search: search || undefined }))
        }
      />
      <FeatureButton
        label={list.isFetching ? 'Memperbarui…' : 'Perbarui data'}
        disabled={list.isFetching}
        onPress={() => {
          void list.refetch();
          void status.refetch();
          if (speciesId) void matches.refetch();
        }}
      />
      {list.error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {list.error.message}
        </Text>
      )}
      {list.data?.data.map((item) => (
        <Quote key={item.id} item={item} />
      ))}
      {!list.data?.data.length && (
        <QueryFeedback
          loading={list.isPending}
          error={list.error}
          empty="Harga sumber belum tersedia untuk pencarian ini."
          retry={list.refetch}
        />
      )}
      {list.data && <Pagination query={query} setQuery={setQuery} meta={list.data.meta} />}
    </FeaturePage>
  );
}
