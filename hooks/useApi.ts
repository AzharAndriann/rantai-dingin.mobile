import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  AppNotification,
  Batch,
  CreateBatchInput,
  Profile,
  Room,
  RoomReadings,
  Species,
} from '@/lib/types';
import { uploadBatchPhoto, type PhotoAsset } from '@/lib/photo-upload';
import type { ApiListResponse } from '@/api/base';
import { checkedListPage, ApiRequestError } from '@/api/request';
import { checkedBatchPhoto } from '@/api/batch/validation';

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
      api<{ photo_url: string }>(`/api/batches/${encodeURIComponent(id)}/photo`, { signal }).then(
        checkedBatchPhoto,
      ),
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

type NotificationPage = {
  data: AppNotification[];
  meta: { total: number; total_page: number; page: number; page_size: number };
};

export const useNotifications = () =>
  useInfiniteQuery({
    queryKey: ['notifications'],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const page = checkedListPage(
        await api<NotificationPage>(`/api/notifications?page=${pageParam}&page_size=${PAGE_SIZE}`, {
          signal,
        }),
        pageParam,
      );
      if (page.data.some((item) => typeof item.title !== 'string' || typeof item.body !== 'string'))
        throw new ApiRequestError('Respons notifikasi tidak sesuai kontrak backend.', 502);
      return page;
    },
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
      const count = typeof data === 'number' ? data : (data?.count ?? data?.unread_count);
      if (!Number.isSafeInteger(count) || (count ?? -1) < 0)
        throw new ApiRequestError('Jumlah notifikasi tidak valid. Coba muat ulang.', 502);
      return count!;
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

type RoomReadingPage = ApiListResponse<RoomReadings['readings'][number]> & {
  room: Room;
  has_more?: boolean;
};
export const useRoomReadings = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['room-readings', id],
    queryFn: async ({ signal }): Promise<RoomReadings> => {
      const result = await api<RoomReadingPage>(
        `/api/rooms/${encodeURIComponent(id)}/readings?page=1&page_size=2000`,
        { signal },
      );
      checkedListPage(result, 1);
      if (
        !result.room ||
        typeof result.room.name !== 'string' ||
        !Number.isFinite(result.room.max_temp_c) ||
        (result.has_more !== undefined && typeof result.has_more !== 'boolean') ||
        result.data.some(
          (item) =>
            !Number.isFinite(item.temp_c) ||
            typeof item.recorded_at !== 'string' ||
            !Number.isFinite(Date.parse(item.recorded_at)),
        )
      )
        throw new ApiRequestError('Respons riwayat suhu tidak sesuai kontrak backend.', 502);
      return {
        room: result.room,
        readings: [...result.data].sort(
          (a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at),
        ),
        total: result.meta.total,
        has_more: result.has_more ?? result.meta.page < result.meta.total_page,
      };
    },
    enabled: !!id && enabled,
    refetchInterval: 30_000,
  });

export const useProfile = () =>
  useQuery({
    queryKey: ['profile'],
    queryFn: async ({ signal }) => {
      const result = await api<{ user: Profile }>('/api/auth/me', { signal });
      if (
        !result?.user ||
        typeof result.user.id !== 'string' ||
        typeof result.user.name !== 'string' ||
        typeof result.user.email !== 'string' ||
        !['MANAGER', 'STAFF'].includes(result.user.role) ||
        typeof result.user.cooperative?.name !== 'string'
      )
        throw new ApiRequestError('Respons profil tidak sesuai kontrak backend.', 502);
      return result.user;
    },
    staleTime: 60_000,
  });
