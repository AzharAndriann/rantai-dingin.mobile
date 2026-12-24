import { useIsFocused } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { loadAllOptions } from '@/api/options';
import { getStockSnapshot } from '@/api/batch/stock';
import type { Room } from '@/api/room/types';
import { useAuth } from '@/lib/auth';

export function useStaffRooms() {
  const userId = useAuth((state) => state.session?.user.id);
  const focused = useIsFocused();
  return useQuery({
    queryKey: ['room/list', 'staff', userId],
    queryFn: ({ signal }) => loadAllOptions<Room>('/api/rooms', signal),
    enabled: !!userId && focused,
    refetchInterval: focused ? 30_000 : false,
  });
}

export function useStaffStock() {
  const userId = useAuth((state) => state.session?.user.id);
  const focused = useIsFocused();
  return useQuery({
    queryKey: ['batch/list', 'staff-summary', userId],
    queryFn: async ({ signal }) => {
      // Publish totals only after every page passes the snapshot checks.
      const batches = await getStockSnapshot('IN_STORAGE', signal);
      const active = batches.filter((batch) => batch.status === 'IN_STORAGE');
      return {
        totalStokKg: active.reduce((total, batch) => total + batch.weight_kg, 0),
        batchAktif: active.length,
      };
    },
    enabled: !!userId && focused,
    refetchInterval: focused ? 30_000 : false,
  });
}
