import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Room, RoomReadings } from '@/lib/types';

export const useRooms = () =>
  useQuery({
    queryKey: ['rooms'],
    queryFn: ({ signal }) => api<Room[]>('/api/rooms', { signal }),
    refetchInterval: 30_000,
  });

export const useRoomReadings = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['room-readings', id],
    queryFn: ({ signal }) =>
      api<RoomReadings>(`/api/rooms/${encodeURIComponent(id)}/readings?take=2000`, { signal }),
    enabled: !!id && enabled,
    refetchInterval: 30_000,
  });
