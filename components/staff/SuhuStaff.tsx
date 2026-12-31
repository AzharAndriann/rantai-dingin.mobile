import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
        showsVerticalScrollIndicator={false}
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
        <LinearGradient
          colors={['#1F5C4A', '#123232']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 24, padding: 20, marginBottom: 20 }}
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xs font-medium text-[#B8E5DD]">{tanggal}</Text>
              <Text className="mt-1 text-2xl font-bold text-white">Monitoring Suhu</Text>
              {profile.data && !profile.isError && (
                <View className="mt-2 flex-row items-center gap-1.5">
                  <Ionicons name="person-circle-outline" size={18} color="#B8E5DD" />
                  <Text className="flex-1 text-sm text-[#DDF1ED]">{profile.data.name}</Text>
                </View>
              )}
            </View>
            <View className="rounded-full bg-white px-3 py-2">
              <NotificationBell />
            </View>
          </View>
          <Pressable
            onPress={() => router.push('/temperature/new')}
            accessibilityRole="button"
            className="mt-5 min-h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 active:opacity-80"
          >
            <Ionicons name="add-circle" size={20} color="#1F5C4A" />
            <Text className="text-sm font-bold text-[#1F5C4A]">Catat suhu manual</Text>
          </Pressable>
        </LinearGradient>

        {(!profile.data || profile.isError) && (
          <QueryFeedback
            loading={profile.isPending}
            error={profile.error}
            empty="Profil belum tersedia."
            retry={profile.refetch}
          />
        )}

        <Text className="mb-3 text-lg font-bold text-[#123232]">Ruang pendingin</Text>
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

        <View className="mb-4 flex-row items-center gap-3 rounded-3xl border border-[#E1EAE7] bg-white p-4">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F1EE]">
            <Ionicons name="stats-chart" size={20} color="#1F5C4A" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-bold text-[#123232]">Tren suhu</Text>
            <Text className="mt-0.5 text-sm leading-5 text-gray-500">
              Riwayat grafik suhu hanya tersedia untuk manajer.
            </Text>
          </View>
          <Ionicons name="lock-closed-outline" size={18} color="#9CA3AF" />
        </View>

        {rooms.data && !rooms.isError && (
          <View className="rounded-3xl border border-[#E1EAE7] bg-white p-4">
            <Text className="text-base font-bold text-[#123232]">Pembacaan terbaru</Text>
            <Text className="mb-3 text-xs text-gray-500">
              Bacaan yang tersedia dari ruang pendingin
            </Text>
            {!readings.length && (
              <Text className="text-sm text-gray-500">Belum ada pembacaan suhu.</Text>
            )}
            {readings.map((reading) => (
              <View
                key={reading.id}
                className="flex-row items-center gap-3 border-t border-gray-100 py-3"
              >
                <View className="h-10 w-10 items-center justify-center rounded-full bg-[#E6F1EE]">
                  <Ionicons name="thermometer-outline" size={20} color="#1F5C4A" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-[#123232]">{reading.roomName}</Text>
                  <Text className="mt-1 text-xs text-gray-500">
                    {new Date(reading.recorded_at).toLocaleString('id-ID')} · {reading.source}
                  </Text>
                </View>
                <View className="rounded-xl bg-[#F0F4F3] px-3 py-1.5">
                  <Text className="text-sm font-bold text-[#123232]">
                    {reading.temp_c.toLocaleString('id-ID', { minimumFractionDigits: 1 })} °C
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
