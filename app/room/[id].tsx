import { useState } from 'react';
import { ScrollView, Text, View, RefreshControl, Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { QueryFeedback } from '@/components/QueryFeedback';
import { FeatureButton } from '@/components/FeatureControls';
import { TempChart } from '@/components/TempChart';
import { useRoomModule } from '@/api/room';
import { createHistorySelection, historyPresets, historyTime } from '@/api/room/history';
import { useAuth } from '@/lib/auth';

export default function RoomHistory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const [selection, setSelection] = useState(() => createHistorySelection(24));
  const { useReadings } = useRoomModule();
  const query = useReadings(id, selection);
  const refresh = () => setSelection((current) => createHistorySelection(current.hours));
  const data = query.data;
  const first = data?.data[0];
  const last = data?.data.at(-1);
  if (!manager)
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 p-6">
        <Text className="text-slate-600">Riwayat suhu hanya tersedia untuk manajer.</Text>
      </View>
    );
  return (
    <ScrollView
      className="flex-1 bg-slate-50"
      contentContainerClassName="gap-4 p-4 pb-12"
      contentContainerStyle={{ width: '100%', maxWidth: 1100, alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={refresh} />}
    >
      <View className="gap-3">
        <Text className="text-2xl font-bold text-slate-900">
          {data?.room.name ?? 'Riwayat suhu ruang'}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {historyPresets.map((preset) => (
            <Pressable
              key={preset.hours}
              accessibilityRole="button"
              accessibilityState={{ selected: selection.hours === preset.hours }}
              onPress={() => setSelection(createHistorySelection(preset.hours))}
              className={`min-h-12 items-center justify-center rounded-xl px-4 py-3 ${selection.hours === preset.hours ? 'bg-[#19624c]' : 'bg-white'}`}
            >
              <Text
                className={`font-semibold ${selection.hours === preset.hours ? 'text-white' : 'text-slate-700'}`}
              >
                {preset.label}
              </Text>
            </Pressable>
          ))}
          <FeatureButton
            label={query.isFetching ? 'Memuat…' : 'Perbarui'}
            onPress={refresh}
            disabled={query.isFetching}
          />
        </View>
        <Text className="text-sm leading-6 text-slate-500">
          {historyTime(selection.from)} — {historyTime(selection.to)}
        </Text>
        <Text className="text-xs leading-5 text-slate-500">
          Rentang tetap selama berpindah halaman. Tekan Perbarui untuk mengambil rentang terbaru.
        </Text>
      </View>
      {data ? (
        <>
          <Text className="text-slate-600">
            Batas aman {data.room.max_temp_c}°C · {data.meta.total.toLocaleString('id-ID')}{' '}
            pembacaan dalam rentang ini
          </Text>
          {query.error && (
            <QueryFeedback loading={false} error={query.error} empty="" retry={query.refetch} />
          )}
          {first && last ? (
            <View className="gap-4 rounded-2xl border border-slate-200 bg-white px-2 py-6">
              <TempChart points={data.data} maxTempC={data.room.max_temp_c} />
              <Text className="px-4 text-xs leading-5 text-slate-500">
                Geser grafik untuk melihat pembacaan pada halaman ini. Garis merah: batas aman.
              </Text>
              <Text className="px-4 text-xs leading-5 text-slate-600">
                Awal grafik: {historyTime(first.recorded_at)}
              </Text>
              <Text className="px-4 text-xs leading-5 text-slate-600">
                Akhir grafik: {historyTime(last.recorded_at)} · {last.temp_c}°C
              </Text>
            </View>
          ) : (
            <Text className="py-10 text-center text-slate-500">
              {selection.page > 1
                ? 'Halaman ini sudah tidak berisi data. Kembali ke halaman pertama atau perbarui.'
                : 'Belum ada pembacaan pada rentang yang dipilih.'}
            </Text>
          )}
          <View className="gap-3">
            <Text accessibilityLiveRegion="polite" className="text-sm leading-6 text-slate-600">
              Halaman {selection.page} dari {Math.max(1, data.meta.total_page)} · Menampilkan{' '}
              {data.data.length} dari {data.meta.total.toLocaleString('id-ID')} pembacaan. Urutan
              dari paling awal.
            </Text>
            <View className="flex-row flex-wrap gap-2">
              <FeatureButton
                label="Pertama"
                disabled={query.isFetching || selection.page === 1}
                onPress={() => setSelection((current) => ({ ...current, page: 1 }))}
              />
              <FeatureButton
                label="Sebelumnya"
                disabled={query.isFetching || selection.page === 1}
                onPress={() =>
                  setSelection((current) => ({ ...current, page: Math.max(1, current.page - 1) }))
                }
              />
              <FeatureButton
                label="Berikutnya"
                disabled={query.isFetching || selection.page >= data.meta.total_page}
                onPress={() => setSelection((current) => ({ ...current, page: current.page + 1 }))}
              />
              <FeatureButton
                label="Terakhir"
                disabled={query.isFetching || selection.page >= data.meta.total_page}
                onPress={() =>
                  setSelection((current) => ({
                    ...current,
                    page: Math.max(1, data.meta.total_page),
                  }))
                }
              />
            </View>
          </View>
        </>
      ) : (
        <QueryFeedback
          loading={query.isPending}
          error={query.error}
          empty="Riwayat suhu belum tersedia."
          retry={query.refetch}
        />
      )}
    </ScrollView>
  );
}
