import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NotificationBell } from '@/components/NotificationBell';
import { QueryFeedback } from '@/components/QueryFeedback';
import { RoomCard } from '@/components/RoomCard';
import { useProfile } from '@/hooks/useApi';
import { useStaffRooms, useStaffStock } from '@/hooks/useStaffData';

export default function StaffHome() {
  const profile = useProfile();
  const rooms = useStaffRooms();
  const stock = useStaffStock();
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
            refreshing={profile.isRefetching || rooms.isRefetching || stock.isRefetching}
            onRefresh={() => {
              void profile.refetch();
              void rooms.refetch();
              void stock.refetch();
            }}
          />
        }
      >
        <View className="mb-4 flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-xs text-gray-500">{tanggal}</Text>
            <Text className="text-2xl font-bold text-[#123232]">
              {profile.data && !profile.isError ? 'Halo, ' + profile.data.name : 'Beranda staf'}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <NotificationBell />
            <Pressable
              onPress={() => router.push('/batch/new')}
              accessibilityRole="button"
              className="rounded-xl bg-[#1F5C4A] px-4 py-3"
            >
              <Text className="text-xs font-semibold text-white">+ Tambah batch</Text>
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

        {stock.data && !stock.isError ? (
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-2xl border border-emerald-200 bg-[#DDF5EA] p-4">
              <Text className="text-xs text-[#123232]">Total stok</Text>
              <Text className="mt-3 text-2xl font-bold text-[#123232]">
                {stock.data.totalStokKg.toLocaleString('id-ID')} kg
              </Text>
            </View>
            <View className="flex-1 rounded-2xl border border-emerald-200 bg-[#DDF5EA] p-4">
              <Text className="text-xs text-[#123232]">Batch aktif</Text>
              <Text className="mt-3 text-2xl font-bold text-[#123232]">
                {stock.data.batchAktif} batch
              </Text>
            </View>
          </View>
        ) : (
          <QueryFeedback
            loading={stock.isPending}
            error={stock.error}
            empty="Informasi stok belum tersedia."
            retry={stock.refetch}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
