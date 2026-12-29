import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { resourcePage } from '../resource';
import type { ApiQuery } from '../base';
import type { HistorySelection, Room, RoomReadingPage, RoomReadingsQuery } from './types';
import { axiosClient } from '@/lib/axiosClient';
import { accessConfig } from '../access';
import { apiRequest } from '../request';
import { checkedRoomReadings, historyQuery } from './history';
export const getRooms = (query: ApiQuery = {}, signal?: AbortSignal) =>
  resourcePage<Room>('/api/rooms', query, signal);
export const getRoomReadings = async (id: string, query: RoomReadingsQuery, signal?: AbortSignal) =>
  checkedRoomReadings(
    await apiRequest(() =>
      axiosClient.get<RoomReadingPage>(`/api/rooms/${encodeURIComponent(id)}/readings`, {
        ...accessConfig(),
        params: query,
        signal,
      }),
    ),
    id,
    query,
  );
export const useRoomModule = () => {
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const useListRooms = (query: ApiQuery) =>
    useQuery({
      queryKey: ['room/list', userId, query],
      queryFn: ({ signal }) => getRooms(query, signal),
      enabled: !!userId,
    });
  const useReadings = (id: string, selection: HistorySelection) => {
    const query = historyQuery(selection);
    return useQuery({
      queryKey: ['room-readings', userId, id, query],
      queryFn: ({ signal }) => getRoomReadings(id, query, signal),
      enabled: !!userId && manager && !!id,
    });
  };
  return { useListRooms, useReadings };
};
