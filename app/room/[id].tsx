import { ScrollView, Text, View, RefreshControl } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { QueryFeedback } from '@/components/QueryFeedback';
import { TempChart } from '@/components/TempChart';
import { useRoomReadings } from '@/hooks/useApi';
import { useAuth } from '@/lib/auth';
import { relativeTime } from '@/lib/format';

export default function RoomHistory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const query = useRoomReadings(id, manager);
  if (!manager)
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 p-6">
        <Text className="text-slate-600">Riwayat suhu hanya tersedia untuk manajer.</Text>
      </View>
    );
  return (
    <ScrollView
      className="flex-1 bg-slate-50"
      contentContainerClassName="p-4 pb-12"
      contentContainerStyle={{ width: '100%', maxWidth: 1100, alignSelf: 'center' }}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => {
            void query.refetch();
          }}
        />
      }
    >
      {query.data ? (
        <>
          <Text className="text-2xl font-bold text-slate-900">{query.data.room.name}</Text>
          <Text className="mb-6 mt-2 text-slate-500">
            Riwayat tersedia {'\u00b7'} batas aman {query.data.room.max_temp_c}
            {'\u00b0C'}
          </Text>
          {query.error && (
            <Text className="mb-3 text-red-600">Pembaruan gagal: {query.error.message}</Text>
          )}
          {query.data.readings.length ? (
            <View className="rounded-2xl bg-white px-2 py-6">
              <TempChart points={query.data.readings} maxTempC={query.data.room.max_temp_c} />
              <Text className="mt-4 px-4 text-xs text-slate-500">
                Geser grafik untuk melihat data berikutnya. Garis merah: batas aman.
              </Text>
            </View>
          ) : (
            <Text className="py-10 text-center text-slate-500">
              Belum ada pembacaan suhu untuk ruang ini.
            </Text>
          )}
          <Text className="mt-4 text-sm text-slate-500">
            Menampilkan {query.data.readings.length} dari {query.data.total} pembacaan.
            {query.data.has_more ? ' Riwayat dibatasi 2.000 pembacaan pertama.' : ''}
          </Text>
          {query.data.readings.at(-1) && (
            <Text className="mt-2 text-xs text-slate-500">
              Pembacaan terakhir pada grafik:{' '}
              {relativeTime(query.data.readings.at(-1)!.recorded_at)}
            </Text>
          )}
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
