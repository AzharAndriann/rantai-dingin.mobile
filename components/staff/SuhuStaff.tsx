import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useProfile } from '@/hooks/useApi';
import { useStaffRooms } from '@/hooks/useStaffData';
import { NotificationBell } from '@/components/NotificationBell';
import { QueryFeedback } from '@/components/QueryFeedback';
import { RoomCard } from '@/components/RoomCard';

export default function SuhuStaff() {
  const profile = useProfile();
  const rooms = useStaffRooms();
  const readings = rooms.isError
    ? []
    : (rooms.data ?? [])
        .flatMap((room) => room.readings.map((reading) => ({ ...reading, roomName: room.name })))
        .sort((a, b) => Date.parse(b.recorded_at) - Date.parse(a.recorded_at));
  const tanggal = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#F0F4F3' }}>
      <ScrollView
        contentContainerClassName="p-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={profile.isRefetching || rooms.isRefetching}
            onRefresh={() => {
              void profile.refetch();
              void rooms.refetch();
            }}
          />
        }
      >
        <View className="mb-4 flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-xs text-gray-500">{tanggal}</Text>
            <Text className="text-2xl font-bold text-[#123232]">Monitoring Suhu</Text>
            {profile.data && !profile.isError && (
              <Text className="text-sm text-gray-600">{profile.data.name}</Text>
            )}
          </View>
          <View className="flex-row items-center gap-2">
            <NotificationBell />
            <Pressable
              onPress={() => router.push('/temperature/new')}
              accessibilityRole="button"
              className="rounded-xl bg-[#1F5C4A] px-4 py-3"
            >
              <Text className="text-xs font-semibold text-white">Catat suhu manual</Text>
            </Pressable>
          </View>
        </View>
        {(!profile.data || profile.isError) && (
          <QueryFeedback
            loading={profile.isPending}
            error={profile.error}
            empty="Profil belum tersedia."
            retry={profile.refetch}
          />
        )}

        {rooms.data?.length && !rooms.isError ? (
          rooms.data.map((room) => <RoomCard key={room.id} room={room} canViewHistory={false} />)
        ) : (
          <QueryFeedback
            loading={rooms.isPending}
            error={rooms.error}
            empty="Belum ada ruang pendingin."
            retry={rooms.refetch}
          />
        )}

        <View className="mb-4 rounded-2xl border border-gray-200 bg-white p-4">
          <Text className="text-base font-bold text-[#123232]">Tren suhu</Text>
          <Text className="mt-2 text-sm text-gray-500">
            Riwayat grafik suhu hanya tersedia untuk manajer.
          </Text>
        </View>
        {rooms.data && !rooms.isError && (
          <View className="rounded-2xl border border-gray-200 bg-white p-4">
            <Text className="text-base font-bold text-[#123232]">Pembacaan terbaru</Text>
            <Text className="mb-3 text-xs text-gray-500">
              Bacaan yang tersedia dari ruang pendingin
            </Text>
            {!readings.length && (
              <Text className="text-sm text-gray-500">Belum ada pembacaan suhu.</Text>
            )}
            {readings.map((reading) => (
              <View key={reading.id} className="border-t border-gray-100 py-3">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="flex-1 text-sm font-semibold text-[#123232]">
                    {reading.roomName}
                  </Text>
                  <Text className="text-sm font-bold text-[#123232]">
                    {reading.temp_c.toLocaleString('id-ID', { minimumFractionDigits: 1 })} °C
                  </Text>
                </View>
                <Text className="mt-1 text-xs text-gray-500">
                  {new Date(reading.recorded_at).toLocaleString('id-ID')} · {reading.source}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
