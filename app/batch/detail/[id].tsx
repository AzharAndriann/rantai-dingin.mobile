import { BatchPhoto } from '@/components/BatchPhoto';
import { ConfirmAction } from '@/components/ConfirmAction';
import { BackButton } from '@/components/BackButton';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBatchModule } from '@/api/batch';
import { QueryFeedback } from '@/components/QueryFeedback';
import { cn } from '@/lib/cn';

const STATUS_CONFIG = {
  IN_STORAGE: {
    label: 'Dalam penyimpanan',
    bg: 'bg-blue-100',
    text: 'text-blue-700',
  },
  SOLD: {
    label: 'Terjual',
    bg: 'bg-green-100',
    text: 'text-green-700',
  },
  DISCARDED: {
    label: 'Dibuang',
    bg: 'bg-red-100',
    text: 'text-red-700',
  },
} as const;

const ROOM_STATUS_CONFIG = {
  GREEN: {
    label: 'Aman',
    bg: 'bg-green-100',
    text: 'text-green-700',
  },
  YELLOW: {
    label: 'Waspada',
    bg: 'bg-yellow-100',
    text: 'text-yellow-700',
  },
  RED: {
    label: 'Bahaya',
    bg: 'bg-red-100',
    text: 'text-red-700',
  },
} as const;

const CONFIDENCE_CONFIG = {
  HIGH: 'text-green-600',
  MEDIUM: 'text-yellow-600',
  LOW: 'text-red-600',
} as const;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (value?: string | null) => {
  if (!value) return '-';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '-';

  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

function DetailItem({ label, value }: { label: string; value: string | number }) {
  return (
    <View className="gap-1">
      <Text className="text-sm text-slate-500">{label}</Text>

      <Text className="font-medium text-slate-900">{value}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-4 gap-4 rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="text-lg font-bold text-slate-900">{title}</Text>

      {children}
    </View>
  );
}

export default function DetailBatch() {
  const insets = useSafeAreaInsets();

  const { id } = useLocalSearchParams<{ id: string }>();

  const { useDetailBatch, useAssessQuality } = useBatchModule();
  const assess = useAssessQuality(id);

  const { data, isLoading, isError, error, refetch } = useDetailBatch(id);

  const handleEdit = () => router.push(`/batch/edit/${id}`);

  const handleDelete = () => {
    Alert.alert('Hapus batch', `Apakah kamu yakin ingin menghapus batch ${data?.code}?`, [
      {
        text: 'Batal',
        style: 'cancel',
      },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          // deleteBatch.mutate(undefined, {
          //   onSuccess: () => {
          //     Alert.alert(
          //       'Berhasil',
          //       'Batch berhasil dihapus.',
          //       [
          //         {
          //           text: 'OK',
          //           onPress: () => router.back(),
          //         },
          //       ],
          //     );
          //   },
          //   onError: (error) => {
          //     Alert.alert(
          //       'Gagal',
          //       error.response?.data?.message ??
          //         'Gagal menghapus batch.',
          //     );
          //   },
          // });
        },
      },
    ]);
  };

  if (isLoading || isError || !data) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 p-4">
        <QueryFeedback
          loading={isLoading}
          error={error}
          empty="Batch tidak ditemukan."
          retry={() => {
            void refetch();
          }}
        />
      </View>
    );
  }

  const status = STATUS_CONFIG[data.status];
  const roomStatus = ROOM_STATUS_CONFIG[data.room.status];

  return (
    <View
      className="flex-1 bg-slate-50"
      //   style={{
      //     paddingTop: insets.top,
      //     paddingLeft: insets.left,
      //     paddingRight: insets.right,
      //   }}
    >
      <View
        className="w-full max-w-[1100px] flex-row items-center gap-3 self-center border-b border-slate-200 bg-white px-4 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <BackButton fallback="/batch" />

        <Text className="min-w-0 flex-1 text-xl font-bold text-slate-900">Detail {data.code}</Text>
      </View>
      <ScrollView
        contentContainerClassName="p-4"
        contentContainerStyle={{
          width: '100%',
          maxWidth: 900,
          alignSelf: 'center',
          paddingBottom: 24,
        }}
      >
        {/* Foto Batch */}
        {data.photo_url ? (
          <View className="mb-4">
            <BatchPhoto key={id} id={id} initiallyVisible />
          </View>
        ) : (
          <View className="mb-4 h-40 items-center justify-center rounded-2xl bg-slate-200">
            <Ionicons name="image-outline" size={48} color="#94a3b8" />
            <Text className="mt-2 text-slate-500">Foto tidak tersedia</Text>
          </View>
        )}

        {/* Header Batch */}
        <View className="mb-5 gap-2">
          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <Text className="min-w-0 max-w-full shrink text-2xl font-bold text-slate-900">
              {data.code}
            </Text>

            <View className={cn('max-w-full rounded-full px-3 py-1', status.bg)}>
              <Text className={cn('text-xs font-semibold', status.text)}>{status.label}</Text>
            </View>
          </View>

          <Text className="text-slate-500">
            {data.species.name} • {data.weight_kg} kg
          </Text>
        </View>

        {/* Informasi Batch */}
        <Section title="Informasi batch">
          <DetailItem label="Kode batch" value={data.code} />

          <DetailItem label="Nama nelayan" value={data.fisherman_name} />

          <DetailItem label="Berat ikan" value={`${data.weight_kg} kg`} />

          <DetailItem label="Jenis ikan" value={data.species.name} />

          <DetailItem label="Waktu diterima" value={formatDate(data.received_at)} />

          <DetailItem label="Terakhir diperbarui" value={formatDate(data.updated_at)} />
        </Section>

        {/* Kualitas Ikan */}
        <Section title="Kualitas ikan">
          <Text className="text-sm leading-6 text-slate-500">
            Penilaian visual adalah estimasi, bukan bukti keamanan pangan.
          </Text>
          <ConfirmAction
            label="Nilai ulang mutu foto"
            description="Kirim foto batch ke layanan AI untuk memperbarui skor mutu dan estimasi umur simpan. Proses ini memakai kuota AI dan dapat memerlukan waktu."
            disabled={!data.photo_url || data.status !== 'IN_STORAGE' || assess.isPending}
            refresh={refetch}
            execute={() => assess.mutateAsync()}
          />

          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <Text className="text-slate-500">Quality score</Text>

            <Text className="text-2xl font-bold text-sky-600">
              {data.quality_score ?? 'Belum dinilai'}
            </Text>
          </View>

          <DetailItem label="Alasan kualitas" value={data.quality_reason || '-'} />

          <DetailItem label="Quality factor" value={data.quality_factor} />

          <DetailItem
            label="Sisa waktu penyimpanan"
            value={data.remaining_hours === null ? 'Belum dihitung' : `${data.remaining_hours} jam`}
          />

          <DetailItem
            label="Prioritas"
            value={data.priority_rank === null ? 'Belum ditentukan' : `#${data.priority_rank}`}
          />

          <View className="gap-1">
            <Text className="text-sm text-slate-500">Confidence</Text>

            <Text className={cn('font-semibold', CONFIDENCE_CONFIG[data.confidence])}>
              {data.confidence}
            </Text>
          </View>
        </Section>

        {/* Informasi Spesies */}
        <Section title="Informasi spesies">
          <DetailItem label="Nama spesies" value={data.species.name} />

          <DetailItem
            label="Masa simpan dasar"
            value={`${data.species.base_shelf_life_hours} jam`}
          />

          <DetailItem label="Suhu aman maksimum" value={`${data.species.max_safe_temp_c} °C`} />

          <DetailItem label="Akselerasi per °C" value={data.species.acceleration_per_deg_c} />

          <DetailItem
            label="Harga referensi per kg"
            value={formatCurrency(data.species.reference_price_per_kg)}
          />
        </Section>

        {/* Informasi Ruangan */}
        <Section title="Penyimpanan">
          <DetailItem label="Nama ruangan" value={data.room.name} />

          <DetailItem label="Suhu ideal" value={`${data.room.ideal_temp_c} °C`} />

          <DetailItem label="Suhu maksimum" value={`${data.room.max_temp_c} °C`} />

          <View className="gap-2">
            <Text className="text-sm text-slate-500">Status ruangan</Text>

            <View className={cn('self-start rounded-full px-3 py-1', roomStatus.bg)}>
              <Text className={cn('text-xs font-semibold', roomStatus.text)}>
                {roomStatus.label}
              </Text>
            </View>
          </View>
        </Section>

        {/* Informasi Penjualan */}
        {data.status === 'SOLD' && (
          <Section title="Informasi penjualan">
            <DetailItem
              label="Harga jual per kg"
              value={
                data.sold_price_per_kg === null
                  ? 'Belum tersedia'
                  : formatCurrency(data.sold_price_per_kg)
              }
            />

            <DetailItem
              label="Total penjualan"
              value={
                data.sold_price_per_kg === null
                  ? 'Belum tersedia'
                  : formatCurrency(data.sold_price_per_kg * data.weight_kg)
              }
            />

            <DetailItem label="Waktu terjual" value={formatDate(data.sold_at)} />
          </Section>
        )}

        {/* Informasi Pembuangan */}
        {data.status === 'DISCARDED' && (
          <Section title="Informasi pembuangan">
            <DetailItem label="Waktu dibuang" value={formatDate(data.discarded_at)} />
          </Section>
        )}
      </ScrollView>

      {/* Bottom Action */}
      <View
        className="w-full max-w-[900px] flex-row flex-wrap gap-3 self-center border-t border-slate-200 bg-white px-4 pt-3"
        style={{
          paddingBottom: insets.bottom + 12,
        }}
      >
        <Pressable
          accessibilityRole="button"
          disabled={true}
          onPress={handleDelete}
          accessibilityState={{ disabled: true }}
          className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-red-600 px-3 py-3 opacity-40"
        >
          {false ? (
            <ActivityIndicator color="#dc2626" />
          ) : (
            <>
              <Ionicons name="trash-outline" size={20} color="#dc2626" />

              <Text className="font-semibold text-red-600">Hapus</Text>
            </>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={data.status !== 'IN_STORAGE'}
          onPress={handleEdit}
          className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-sky-600 px-3 py-3 disabled:opacity-40"
        >
          <Ionicons name="create-outline" size={20} color="white" />

          <Text className="min-w-0 shrink text-center font-semibold text-white">Ubah batch</Text>
        </Pressable>
      </View>
    </View>
  );
}
