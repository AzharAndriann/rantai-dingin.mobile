import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  Activity,
  AppNotification,
  Approval,
  Batch,
  ChatMessage,
  CreateBatchInput,
  Profile,
  Room,
  RoomReadings,
  Species,
} from '@/lib/types';
import { uploadBatchPhoto, type PhotoAsset } from '@/lib/photo-upload';

const PAGE_SIZE = 50;

export const useSpecies = () =>
  useQuery({
    queryKey: ['species'],
    queryFn: ({ signal }) => api<Species[]>('/api/batches/species', { signal }),
    staleTime: 300_000,
  });

export const useBatchPhoto = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['batch-photo', id],
    queryFn: ({ signal }) =>
      api<{ photo_url: string }>(`/api/batches/${encodeURIComponent(id)}/photo`, { signal }),
    enabled,
    staleTime: 240_000,
  });

export function useCreateBatch() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ photo, ...input }: CreateBatchInput & { photo?: PhotoAsset }) => {
      const photo_key = photo
        ? await uploadBatchPhoto(photo, {
            requestUpload: (mime) =>
              api('/api/batches/photo-upload', {
                method: 'POST',
                body: JSON.stringify({ mime_type: mime }),
              }),
          })
        : undefined;
      return api<Batch>('/api/batches', {
        method: 'POST',
        body: JSON.stringify({ ...input, photo_key }),
      });
    },
    onSuccess: async () => {
      await Promise.all(
        ['batches', 'activity'].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
}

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

type NotificationPage = {
  data: AppNotification[];
  meta: { total: number; total_page: number; page: number; page_size: number };
};

export const useNotifications = () =>
  useInfiniteQuery({
    queryKey: ['notifications'],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api<NotificationPage>(`/api/notifications?page=${pageParam}&page_size=${PAGE_SIZE}`, {
        signal,
      }),
    getNextPageParam: ({ meta }) => (meta.page < meta.total_page ? meta.page + 1 : undefined),
    select: (result) => ({ ...result, pages: result.pages.map((p) => p.data) }),
    refetchInterval: 30_000,
  });

export const useUnreadCount = () =>
  useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async ({ signal }) => {
      const data = await api<number | { count?: number; unread_count?: number }>(
        '/api/notifications/unread-count',
        { signal },
      );
      return typeof data === 'number' ? data : (data.count ?? data.unread_count ?? 0);
    },
    refetchInterval: 30_000,
  });

export function useMarkNotificationRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useMarkAllNotificationsRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api('/api/notifications/read-all', { method: 'PATCH' }), 
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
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

export const useProfile = () =>
  useQuery({
    queryKey: ['profile'],
    queryFn: async ({ signal }) =>
      (await api<{ user: Profile }>('/api/auth/me', { signal })).user,
    staleTime: 60_000,
  });