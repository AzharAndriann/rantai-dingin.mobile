import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { resourcePage } from '../resource';
import type { ApiQuery } from '../base';
import type { Room } from './types';
export const getRooms = (query: ApiQuery = {}, signal?: AbortSignal) =>
  resourcePage<Room>('/api/rooms', query, signal);
export const useRoomModule = () => {
  const userId = useAuth((state) => state.session?.user.id);
  const useListRooms = (query: ApiQuery) =>
    useQuery({
      queryKey: ['room/list', userId, query],
      queryFn: ({ signal }) => getRooms(query, signal),
      enabled: !!userId,
    });
  return { useListRooms };
};
