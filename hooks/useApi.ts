import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Batch, Room, RoomReadings } from '@/lib/types';

const PAGE_SIZE = 50;

export function useApiPages<T>(key: string, path: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: [key],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      api<T[]>(`${path}${path.includes('?') ? '&' : '?'}take=${PAGE_SIZE}&skip=${pageParam}`, {
        signal,
      }),
    getNextPageParam: (lastPage, _pages, offset) =>
      lastPage.length === PAGE_SIZE ? offset + PAGE_SIZE : undefined,
    enabled,
    refetchInterval: 30_000,
  });
}

export const useBatches = () => useApiPages<Batch>('batches', '/api/batches?status=IN_STORAGE');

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
