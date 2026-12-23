import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { RoomCard } from '@/components/RoomCard';
import { QueryFeedback } from '@/components/QueryFeedback';
import SuhuStaff from '@/components/staff/SuhuStaff';
import { useRooms } from '@/hooks/useApi';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'expo-router';
import { NotificationBell } from '@/components/NotificationBell';

const quickActions = [
  {
    label: 'Buyer',
    icon: 'people-outline' as const,
    route: '/(manager)/buyer' as const,
  },
  {
    label: 'Dummy',
    icon: 'people-outline' as const,
    route: '/buyer' as const,
  },
  {
    label: 'Dummy',
    icon: 'people-outline' as const,
    route: '/buyer' as const,
  },
  {
    label: 'Dummy',
    icon: 'people-outline' as const,
    route: '/buyer' as const,
  },
  
];

function DaftarRuang() {
  const query = useRooms();
  const router = useRouter();
  return (
    <Screen title="Ruang Pendingin">
      <FlatList
        data={query.data ?? []}
        keyExtractor={(room) => room.id}
        contentContainerClassName="p-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              void query.refetch();
            }}
          />
        }
        renderItem={({ item }) => <RoomCard room={item} canViewHistory />}
        ListHeaderComponent={
          <View className="mb-5">
            {/* Quick Actions */}
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-semibold text-slate-800">Menu</Text>
              <NotificationBell />
            </View>

            <FlatList
              data={quickActions}
              numColumns={5}
              columnWrapperStyle={
                quickActions.length < 5
                  ? { gap: 20 }
                  : {
                      justifyContent: 'space-between',
                    }
              }
              contentContainerStyle={{ gap: 12 }}
              scrollEnabled={false}
              keyExtractor={(item) => item.label}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => router.push(item.route)}
                  style={{ width: '16%' }}
                  className="items-center"
                >
                  <View className="aspect-square w-full items-center justify-center rounded-2xl bg-blue-100">
                    <Ionicons name={item.icon} size={24} color="#2563EB" />
                  </View>

                  <Text className="mt-2 text-center text-xs font-medium text-slate-700">
                    {item.label}
                  </Text>
                </Pressable>
              )}
            />
            {/* Room List Title */}
            <Text className="mt-5 text-lg font-semibold text-slate-800">Daftar Ruang</Text>

            {query.error && query.data?.length ? (
              <Text className="mt-2 text-red-600">Pembaruan gagal: {query.error.message}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <QueryFeedback
            loading={query.isPending}
            error={query.error}
            empty="Belum ada ruang pendingin."
            retry={query.refetch}
          />
        }
      />
    </Screen>
  );
}

export default function Rooms() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  return manager ? <DaftarRuang /> : <SuhuStaff />;
}
