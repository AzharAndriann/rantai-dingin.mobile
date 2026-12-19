import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Activity, Approval, Batch, ChatMessage, Room, RoomReadings } from '@/lib/types';

const PAGE_SIZE = 50;

export const useChat = (enabled: boolean) => useApiPages<ChatMessage>('chat', '/api/chat', enabled);

export function useSendChat() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (message: string) =>
      api<{ summary: string }>('/api/chat', {
        method: 'POST',
        timeoutMs: 180_000,
        body: JSON.stringify({ message }),
      }),
    onSettled: async () => {
      await Promise.all(
        ['chat', 'approvals', 'batches', 'rooms', 'activity'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
}

export const useActivity = (enabled: boolean) =>
  useApiPages<Activity>('activity', '/api/activity', enabled);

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

export const useApprovals = () =>
  useApiPages<Approval>('approvals', '/api/approvals?status=PENDING');

export function useDecideApproval() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      reason,
    }: {
      id: string;
      decision: 'approve' | 'reject';
      reason?: string;
    }) =>
      api(`/api/approvals/${encodeURIComponent(id)}/${decision}`, {
        method: 'POST',
        body: JSON.stringify(decision === 'reject' ? { reason } : {}),
      }),
    onSuccess: async () => {
      await Promise.all(
        ['batches', 'activity', 'rooms', 'room-readings'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['approvals'] }),
  });
}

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
