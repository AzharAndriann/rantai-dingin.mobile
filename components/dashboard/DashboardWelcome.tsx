import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { DashboardOverview } from '@/api/dashboard/types';

export function DashboardWelcome({
  name,
  data,
  wide,
}: {
  name: string;
  data?: DashboardOverview;
  wide: boolean;
}) {
  const counts = data?.summary.room_status_counts;
  const attention = (counts?.red ?? 0) + (counts?.yellow ?? 0);
  const stale = data?.rooms.filter((room) => room.reading_stale).length ?? 0;
  const state = !data
    ? 'Memuat kondisi ruang'
    : !data.rooms.length
      ? 'Belum ada ruang'
      : attention || stale
        ? 'Perlu ditinjau'
        : 'Status terakhir aman';
  return (
    <View
      className="overflow-hidden rounded-3xl bg-[#174f40] p-6 md:p-8"
      style={{
        gap: 24,
        flexDirection: wide ? 'row' : 'column',
        alignItems: wide ? 'center' : 'stretch',
      }}
    >
      <View style={{ flex: 1, minWidth: 0 }} className="gap-4">
        <View className="flex-row items-center gap-2">
          <View className="h-1.5 w-1.5 rounded-full bg-[#a6d6ac]" />
          <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-[#c1dbc8]">
            RINGKASAN OPERASIONAL
          </Text>
        </View>
        <View className="gap-2">
          <Text
            accessibilityRole="header"
            className="text-2xl font-bold leading-9 text-white md:text-3xl"
          >
            Halo, {name}.
          </Text>
          <Text className="max-w-xl text-sm leading-6 text-[#d1e3d8]">
            Pantau stok ikan, kondisi ruang, dan keputusan yang perlu Anda tinjau dalam satu tempat.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tambahkan batch ikan baru"
          onPress={() => router.push('/batch/new')}
          className="min-h-12 max-w-full flex-row items-center gap-2 self-start rounded-xl bg-[#eef6eb] px-4 py-3"
        >
          <Ionicons name="add" size={19} color="#174f40" />
          <Text className="shrink font-semibold text-[#174f40]">Tambah batch</Text>
        </Pressable>
      </View>
      {data && (
        <View
          className="gap-4 rounded-2xl border border-[#ffffff24] bg-[#ffffff0a] p-5"
          style={{ width: wide ? 290 : '100%' }}
        >
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text className="text-xs font-medium text-[#c5ded0]">Kondisi penyimpanan</Text>
            <Ionicons name="snow-outline" size={20} color="#c5ded0" />
          </View>
          <Text
            className="text-lg font-semibold"
            style={{ color: attention || stale ? '#f4d997' : '#e5f2d5' }}
          >
            {state}
          </Text>
          <View className="flex-row flex-wrap gap-4">
            {(
              [
                { label: 'Aman', value: counts?.green ?? 0, color: '#b5dab4' },
                { label: 'Waspada', value: counts?.yellow ?? 0, color: '#f4d997' },
                { label: 'Bahaya', value: counts?.red ?? 0, color: '#f0b0a0' },
              ] as const
            ).map((item) => (
              <View key={item.label} className="gap-1">
                <Text className="text-xl font-bold text-white">{item.value}</Text>
                <View className="flex-row items-center gap-1.5">
                  <View
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <Text className="text-[11px] text-[#c5ded0]">{item.label}</Text>
                </View>
              </View>
            ))}
          </View>
          {stale > 0 && (
            <Text className="text-xs leading-5 text-[#f4d997]">
              {stale} ruang memiliki bacaan lama atau belum memiliki bacaan sensor.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
