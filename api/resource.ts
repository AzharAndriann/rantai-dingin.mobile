import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { axiosClient } from '@/lib/axiosClient';
import { apiRequest, checkedListPage } from './request';
import type { ApiListResponse, ApiQuery } from './base';

export const resourcePage = async <T>(path: string, query: ApiQuery, signal?: AbortSignal) =>
  checkedListPage(
    await apiRequest(() => axiosClient.get<ApiListResponse<T>>(path, { params: query, signal })),
    query.page ?? 1,
  );
export async function refreshWorkspace(client: QueryClient, key: string) {
  await Promise.all(
    [
      key + '/list',
      key + '/detail',
      'dashboard/overview',
      'batch/list',
      'batch/detail',
      'batch/photo',
      'batch-photo',
      'batch/filter-options',
      'species/list',
      'room/list',
      'rooms',
      'room-readings',
      'buyer/list',
      'buyer/detail',
      'offer/options',
      'buyer/species-options',
      'market-price/species-options',
      'market-price/species',
      'approval/list',
      'approval/detail',
      'offer/list',
      'offer/detail',
      'delivery/list',
      'delivery/detail',
      'activity/source',
      'activity/detail',
    ].map((item) => client.invalidateQueries({ queryKey: [item] })),
  );
}
export function useResourceModule<T extends { id: string }, P extends object>(
  key: string,
  path: string,
  options?: {
    managerOnly?: boolean;
    onSaved?: (item: T, input: { id?: string; values: P }) => void;
  },
) {
  const client = useQueryClient();
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const allowed = !!userId && (options?.managerOnly !== false ? manager : true);
  const fetchDetail = (id: string) =>
    apiRequest(() => axiosClient.get<T>(path + '/' + encodeURIComponent(id)));
  const useList = (query: ApiQuery, enabled = true) =>
    useQuery({
      queryKey: [key + '/list', userId, query],
      queryFn: ({ signal }) => resourcePage<T>(path, query, signal),
      enabled: allowed && enabled,
    });
  const useDetail = (id: string, enabled = true) =>
    useQuery({
      queryKey: [key + '/detail', userId, id],
      queryFn: ({ signal }) =>
        apiRequest(() => axiosClient.get<T>(path + '/' + encodeURIComponent(id), { signal })),
      enabled: allowed && !!id && enabled,
      refetchInterval: key === 'delivery' ? 10_000 : false,
    });
  const useSave = () =>
    useMutation({
      mutationFn: ({ id, values }: { id?: string; values: P }) =>
        apiRequest(() =>
          id
            ? axiosClient.patch<T>(path + '/' + encodeURIComponent(id), values)
            : axiosClient.post<T>(path, values),
        ),
      retry: false,
      onSuccess: async (item, input) => {
        options?.onSaved?.(item, input);
        await refreshWorkspace(client, key);
      },
    });
  const useRemove = () =>
    useMutation({
      mutationFn: (id: string) =>
        apiRequest(() =>
          axiosClient.delete<{ success: boolean }>(path + '/' + encodeURIComponent(id)),
        ),
      retry: false,
      onSuccess: () => refreshWorkspace(client, key),
    });
  return { useList, useDetail, useSave, useRemove, fetchDetail };
}
