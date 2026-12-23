import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest, checkedListPage, ApiRequestError } from '../request';
import type { ApiListResponse } from '../base';
import type { Activity, ActivityQuery } from './types';

const MAX_RECORDS = 10_000;
export const getActivityPage = async (query: ActivityQuery, signal?: AbortSignal) =>
  checkedListPage(
    await apiRequest(() =>
      axiosClient.get<ApiListResponse<Activity>>('/api/activity', { params: query, signal }),
    ),
    query.page ?? 1,
  );

// The API exposes only search/page/page_size. Never apply local filters to a partial page.
async function loadActivities(
  search: string,
  signal?: AbortSignal,
  targetId?: string,
): Promise<Activity[]> {
  const rows = new Map<string, Activity>();
  let expectedTotal: number | undefined;
  for (let page = 1; ; page += 1) {
    const result = await getActivityPage(
      { page, page_size: 100, search: search || undefined },
      signal,
    );
    if (result.meta.total > MAX_RECORDS)
      throw new ApiRequestError(
        'Riwayat melebihi 10.000 aktivitas. Persempit pencarian berdasarkan tindakan, alasan, atau alat terlebih dahulu.',
        422,
      );
    if (expectedTotal !== undefined && expectedTotal !== result.meta.total)
      throw new ApiRequestError(
        'Riwayat berubah saat dimuat. Perbarui untuk memperoleh hasil lengkap.',
        409,
      );
    expectedTotal = result.meta.total;
    for (const item of result.data) {
      if (
        !item ||
        typeof item.id !== 'string' ||
        !['AGENT', 'USER', 'SYSTEM'].includes(item.actor_type) ||
        typeof item.action !== 'string' ||
        typeof item.created_at !== 'string' ||
        !Number.isFinite(Date.parse(item.created_at))
      )
        throw new ApiRequestError('Respons aktivitas tidak sesuai kontrak backend.', 502);
      if (targetId === item.id) return [item];
      rows.set(item.id, item);
    }
    if (result.meta.page >= result.meta.total_page) {
      if (rows.size !== expectedTotal)
        throw new ApiRequestError(
          'Riwayat belum lengkap. Perbarui sebelum menggunakan filter.',
          409,
        );
      return targetId ? [] : [...rows.values()];
    }
    if (!result.data.length)
      throw new ApiRequestError('Halaman aktivitas belum lengkap. Silakan perbarui.', 502);
  }
}

export const getActivities = (search: string, signal?: AbortSignal) =>
  loadActivities(search, signal);
export const getActivityDetail = async (id: string, signal?: AbortSignal) => {
  const [item] = await loadActivities('', signal, id);
  if (!item) throw new ApiRequestError('Aktivitas tidak ditemukan atau tidak dapat diakses.', 404);
  return item;
};

function useStopInactiveList(enabled: boolean, search: string, userId: string | undefined) {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled)
      void client.cancelQueries({ queryKey: ['activity/source', userId, search], exact: true });
  }, [enabled, search, client, userId]);
}

export const useActivityModule = () => {
  const client = useQueryClient();
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const useListActivities = (search: string, enabled = true) => {
    const result = useQuery({
      queryKey: ['activity/source', userId, search],
      queryFn: ({ signal }) => getActivities(search, signal),
      enabled: manager && !!userId && enabled,
      refetchOnMount: 'always',
    });
    useStopInactiveList(enabled, search, userId);
    return result;
  };
  const useDetailActivity = (id: string, enabled = true) =>
    useQuery({
      queryKey: ['activity/detail', userId, id],
      queryFn: ({ signal }) => getActivityDetail(id, signal),
      enabled: manager && !!userId && !!id && enabled,
      staleTime: Infinity, // Audit rows are append-only; explicit refresh remains available.
    });
  const rememberActivity = (item: Activity) => {
    if (manager && userId) client.setQueryData(['activity/detail', userId, item.id], item);
  };
  return { useListActivities, useDetailActivity, rememberActivity };
};
