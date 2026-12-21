import { FlatList, RefreshControl, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { RoomCard } from '@/components/RoomCard';
import { QueryFeedback } from '@/components/QueryFeedback';
import SuhuStaff from '@/components/staff/SuhuStaff';
import { useRooms } from '@/hooks/useApi';
import { useAuth } from '@/lib/auth';

function DaftarRuang() {
  const query = useRooms();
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
          query.error && query.data?.length ? (
            <Text className="mb-3 text-red-600">Pembaruan gagal: {query.error.message}</Text>
          ) : undefined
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