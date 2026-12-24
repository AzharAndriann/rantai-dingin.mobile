import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { axiosClient } from '@/lib/axiosClient';
import { apiRequest, checkedListPage, ApiRequestError } from './request';
import type { ApiListResponse, ApiQuery } from './base';
import { accessConfig } from './access';

export const resourcePage = async <T>(path: string, query: ApiQuery, signal?: AbortSignal) =>
  checkedListPage(
    await apiRequest(() =>
      axiosClient.get<ApiListResponse<T>>(path, { ...accessConfig(false), params: query, signal }),
    ),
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
    validate?: (value: unknown, mode: 'list' | 'detail' | 'write') => T;
    save?: (input: { id?: string; values: P }) => Promise<T>;
    remove?: (id: string) => Promise<{ success: boolean }>;
    onSaved?: (item: T, input: { id?: string; values: P }) => void;
  },
) {
  const client = useQueryClient();
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const allowed = !!userId && (options?.managerOnly !== false ? manager : true);
  const validate = (value: unknown, mode: 'list' | 'detail' | 'write') => {
    if (!value || typeof value !== 'object' || typeof (value as { id?: unknown }).id !== 'string')
      throw new ApiRequestError('Respons data tidak valid. Perbarui halaman.', 502);
    return options?.validate ? options.validate(value, mode) : (value as T);
  };
  const fetchDetail = async (id: string, signal?: AbortSignal) =>
    validate(
      await apiRequest(() =>
        axiosClient.get<T>(path + '/' + encodeURIComponent(id), {
          ...accessConfig(options?.managerOnly !== false),
          signal,
        }),
      ),
      'detail',
    );
  const useList = (query: ApiQuery, enabled = true) =>
    useQuery({
      queryKey: [key + '/list', userId, query],
      queryFn: async ({ signal }) => {
        accessConfig(options?.managerOnly !== false);
        const page = await resourcePage<T>(path, query, signal);
        return { ...page, data: page.data.map((item) => validate(item, 'list')) };
      },
      enabled: allowed && enabled,
    });
  const useDetail = (id: string, enabled = true) =>
    useQuery({
      queryKey: [key + '/detail', userId, id],
      queryFn: ({ signal }) => fetchDetail(id, signal),
      enabled: allowed && !!id && enabled,
      refetchInterval: (query) =>
        key === 'delivery' &&
        !(
          query.state.error instanceof ApiRequestError &&
          [401, 403, 404].includes(query.state.error.status ?? 0)
        )
          ? 10_000
          : false,
    });
  const useSave = () =>
    useMutation({
      mutationFn: async (input: { id?: string; values: P }) => {
        const config = accessConfig(options?.managerOnly !== false);
        const result = options?.save
          ? await options.save(input)
          : await apiRequest(() =>
              input.id
                ? axiosClient.patch<T>(
                    path + '/' + encodeURIComponent(input.id),
                    input.values,
                    config,
                  )
                : axiosClient.post<T>(path, input.values, config),
            );
        return validate(result, 'write');
      },
      retry: false,
      onSuccess: async (item, input) => {
        options?.onSaved?.(item, input);
        await refreshWorkspace(client, key);
      },
    });
  const useRemove = () =>
    useMutation({
      mutationFn: (id: string) => {
        const config = accessConfig(options?.managerOnly !== false);
        return options?.remove
          ? options.remove(id)
          : apiRequest(() =>
              axiosClient.delete<{ success: boolean }>(path + '/' + encodeURIComponent(id), config),
            );
      },
      retry: false,
      onSuccess: () => refreshWorkspace(client, key),
    });
  return { useList, useDetail, useSave, useRemove, fetchDetail };
}
