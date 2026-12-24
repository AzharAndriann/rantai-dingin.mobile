import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { DashboardOverview, DashboardRoom } from '@/api/dashboard/types';
import { displayDateTime } from '@/components/DetailSection';

export function DashboardPanel({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <View
      className="rounded-2xl border border-[#e2e9e4] bg-white p-5 md:p-6"
      style={{ minWidth: 0 }}
    >
      <View className="mb-5 flex-row flex-wrap items-center justify-between gap-3 border-b border-[#edf1ed] pb-4">
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0 }}>
          <Text accessibilityRole="header" className="text-base font-bold text-[#244638]">
            {title}
          </Text>
          <Text className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</Text>
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

export function RiskBatches({ batches }: { batches: DashboardOverview['top_risk_batches'] }) {
  const [panelWidth, setPanelWidth] = useState(0);
  const wide = panelWidth >= 480;
  return (
    <DashboardPanel
      title="Prioritas batch"
      subtitle="Dahulukan batch dengan estimasi sisa umur simpan terpendek."
      action={
        <Pressable accessibilityRole="button" onPress={() => router.push('/batch')}>
          <Text className="py-2 text-xs font-semibold text-[#19624c]">Lihat stok →</Text>
        </Pressable>
      }
    >
      {!batches.length ? (
        <Text className="py-8 text-center text-sm leading-6 text-slate-500">
          Belum ada batch aktif dengan estimasi umur simpan. Lihat stok untuk meninjau batch yang
          belum dihitung.
        </Text>
      ) : (
        <View onLayout={(event) => setPanelWidth(event.nativeEvent.layout.width)}>
          {wide && (
            <View className="mb-1 flex-row gap-3 border-b border-slate-100 pb-3">
              <Text className="flex-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Batch / ikan
              </Text>
              <Text className="w-20 text-right text-xs font-semibold text-slate-400">Berat</Text>
              <Text className="w-24 text-right text-xs font-semibold text-slate-400">
                Sisa estimasi
              </Text>
            </View>
          )}
          {batches.map((batch, index) => {
            const hours = batch.remaining_hours;
            const urgent = hours !== null && hours <= 12;
            return (
              <Pressable
                key={batch.id}
                accessibilityRole="button"
                accessibilityLabel={'Buka batch ' + batch.code}
                onPress={() => router.push('/batch/detail/' + encodeURIComponent(batch.id))}
                className="flex-row flex-wrap items-center gap-3 border-b border-[#f0f3ee] py-4 active:bg-[#f6f9f4]"
              >
                <View
                  className="h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: urgent ? '#fbf1e3' : '#edf3eb' }}
                >
                  <Text
                    className="text-xs font-bold"
                    style={{ color: urgent ? '#b17d36' : '#74916f' }}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </Text>
                </View>
                <View
                  className="gap-1"
                  style={{ flexGrow: 1, flexShrink: 1, flexBasis: 120, minWidth: 0 }}
                >
                  <Text numberOfLines={1} className="font-semibold text-[#183e32]">
                    {batch.code}
                  </Text>
                  <Text numberOfLines={2} className="text-xs leading-5 text-slate-500">
                    {batch.species.name} · {batch.room.name}
                    {!wide ? ' · ' + batch.weight_kg.toLocaleString('id-ID') + ' kg' : ''}
                  </Text>
                </View>
                {wide && (
                  <Text className="w-20 text-right text-sm text-slate-600">
                    {batch.weight_kg.toLocaleString('id-ID')} kg
                  </Text>
                )}
                <View
                  className={
                    'w-24 gap-1 rounded-xl px-2 py-2 ' + (urgent ? 'bg-[#fcf2e3]' : 'bg-[#edf5ec]')
                  }
                >
                  <Text
                    className={
                      'text-center text-sm font-semibold ' +
                      (urgent ? 'text-orange-700' : 'text-emerald-700')
                    }
                  >
                    {hours === null
                      ? 'Belum dihitung'
                      : Math.max(0, hours).toLocaleString('id-ID', { maximumFractionDigits: 1 }) +
                        ' jam'}
                  </Text>
                  <Text
                    className="text-center text-[9px] font-medium"
                    style={{ color: urgent ? '#b18852' : '#799570' }}
                  >
                    {urgent ? 'Prioritaskan' : 'Estimasi sisa'}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </DashboardPanel>
  );
}

export function StockComposition({ stock }: { stock: DashboardOverview['stock_by_species'] }) {
  const [all, setAll] = useState(false);
  const sorted = useMemo(
    () =>
      [...stock].sort(
        (a, b) => b.weight_kg - a.weight_kg || a.species_name.localeCompare(b.species_name),
      ),
    [stock],
  );
  const total = sorted.reduce((sum, item) => sum + item.weight_kg, 0);
  return (
    <DashboardPanel
      title="Komposisi stok"
      subtitle="Sebaran berat ikan yang masih berada di penyimpanan."
    >
      {!sorted.length ? (
        <Text className="py-6 text-center text-sm text-slate-500">
          Belum ada stok dalam penyimpanan.
        </Text>
      ) : (
        <View className="gap-5">
          <View className="flex-row flex-wrap items-end justify-between gap-3 rounded-xl bg-[#f3f7ef] p-4">
            <View className="gap-1">
              <Text className="text-[10px] font-semibold uppercase tracking-widest text-[#7c8e73]">
                TOTAL STOK
              </Text>
              <Text className="text-2xl font-bold text-[#31513a]">
                {total.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg
              </Text>
            </View>
            <Text className="text-xs text-[#83907b]">{sorted.length} jenis ikan</Text>
          </View>
          {(all ? sorted : sorted.slice(0, 6)).map((item, index) => {
            const share =
              total > 0 ? Math.max(0, Math.min(100, (item.weight_kg / total) * 100)) : 0;
            return (
              <View key={item.species_id} className="gap-2">
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1" style={{ minWidth: 0 }}>
                    <Text className="text-sm font-semibold text-[#183e32]">
                      {item.species_name}
                    </Text>
                    <Text className="mt-1 text-xs text-slate-400">{item.batch_count} batch</Text>
                  </View>
                  <Text className="text-sm font-semibold text-slate-600">
                    {item.weight_kg.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg
                  </Text>
                </View>
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel={'Porsi stok ' + item.species_name}
                  accessibilityValue={{ min: 0, max: 100, now: share }}
                  className="h-1.5 overflow-hidden rounded-full bg-[#edf3e9]"
                >
                  <View
                    style={{
                      width: (share + '%') as `${number}%`,
                      backgroundColor: [
                        '#63865c',
                        '#a0b18b',
                        '#bfab75',
                        '#7e9c94',
                        '#a6b59d',
                        '#c4cbb9',
                      ][index % 6],
                    }}
                    className="h-full rounded-full"
                  />
                </View>
              </View>
            );
          })}
          {sorted.length > 6 && (
            <Pressable accessibilityRole="button" onPress={() => setAll((value) => !value)}>
              <Text className="text-sm font-semibold text-[#19624c]">
                {all ? 'Tampilkan ringkas' : 'Lihat semua jenis ikan (' + sorted.length + ')'}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </DashboardPanel>
  );
}

const roomTone = {
  GREEN: { label: 'Aman', text: 'text-emerald-700', background: 'bg-emerald-50' },
  YELLOW: { label: 'Waspada', text: 'text-amber-700', background: 'bg-amber-50' },
  RED: { label: 'Bahaya', text: 'text-red-700', background: 'bg-red-50' },
};
export function RoomOverview({ rooms }: { rooms: DashboardRoom[] }) {
  const [all, setAll] = useState(false);
  const sorted = useMemo(
    () =>
      [...rooms].sort((a, b) => {
        const rank = { RED: 0, YELLOW: 1, GREEN: 2 };
        return rank[a.status] - rank[b.status] || a.name.localeCompare(b.name);
      }),
    [rooms],
  );
  return (
    <DashboardPanel
      title="Ruang pendingin"
      subtitle="Bacaan terakhir dari setiap ruang penyimpanan."
    >
      {!sorted.length ? (
        <Text className="py-6 text-center text-sm text-slate-500">Belum ada ruang pendingin.</Text>
      ) : (
        <View className="gap-3">
          {(all ? sorted : sorted.slice(0, 3)).map((room) => {
            const tone = roomTone[room.status];
            return (
              <Pressable
                key={room.id}
                accessibilityRole="button"
                accessibilityLabel={'Lihat riwayat suhu ' + room.name}
                onPress={() => router.push('/room/' + encodeURIComponent(room.id))}
                className="gap-3 rounded-2xl border border-[#e8eee7] bg-[#f8faf6] p-4 active:bg-[#edf3e8]"
              >
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-2" style={{ minWidth: 0 }}>
                    <Ionicons name="snow-outline" size={17} color="#34755d" />
                    <Text numberOfLines={2} className="flex-1 text-sm font-semibold text-[#183e32]">
                      {room.name}
                    </Text>
                  </View>
                  <Text
                    className={
                      'rounded-full px-2 py-1 text-xs font-semibold ' +
                      tone.background +
                      ' ' +
                      tone.text
                    }
                  >
                    {tone.label}
                  </Text>
                </View>
                <View className="flex-row flex-wrap items-end justify-between gap-2">
                  <Text className="text-3xl font-bold tracking-tight text-[#244638]">
                    {room.latest_reading
                      ? room.latest_reading.temp_c.toLocaleString('id-ID', {
                          maximumFractionDigits: 1,
                        }) + ' °C'
                      : 'Belum ada bacaan'}
                  </Text>
                  <Text className="text-xs text-slate-400">Batas {room.max_temp_c} °C</Text>
                </View>
                {room.reading_stale && (
                  <Text className="text-xs leading-5 text-amber-700">
                    {room.latest_reading
                      ? 'Bacaan lebih dari 15 menit lalu; periksa sensor sebelum mengandalkan status.'
                      : 'Status belum didukung bacaan sensor.'}
                  </Text>
                )}
                <Text className="text-xs leading-5 text-slate-400">
                  {room.latest_reading
                    ? displayDateTime(room.latest_reading.recorded_at)
                    : 'Menunggu data sensor'}
                </Text>
              </Pressable>
            );
          })}
          {sorted.length > 3 && (
            <Pressable accessibilityRole="button" onPress={() => setAll((value) => !value)}>
              <Text className="py-2 text-xs font-semibold text-[#19624c]">
                {all ? 'Tampilkan ringkas' : 'Lihat semua ruang (' + sorted.length + ')'}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </DashboardPanel>
  );
}
