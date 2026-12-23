import { useQuery } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest, checkedListPage } from '../request';
import type { ApiListResponse } from '../base';
import type { Approval, ApprovalDetail, ApprovalQuery } from './types';

export const getApprovals = async (query: ApprovalQuery, signal?: AbortSignal) =>
  checkedListPage(
    await apiRequest(() =>
      axiosClient.get<ApiListResponse<Approval>>('/api/approvals', { params: query, signal }),
    ),
    query.page ?? 1,
  );
export const getApprovalDetail = (id: string, signal?: AbortSignal) =>
  apiRequest(() =>
    axiosClient.get<ApprovalDetail>('/api/approvals/' + encodeURIComponent(id), { signal }),
  );

export const useApprovalModule = () => {
  const userId = useAuth((state) => state.session?.user.id);
  const useListApprovals = (query: ApprovalQuery, enabled = true) =>
    useQuery({
      queryKey: ['approval/list', userId, query],
      queryFn: ({ signal }) => getApprovals(query, signal),
      enabled: !!userId && enabled,
      refetchInterval: 30_000,
    });
  const useDetailApproval = (id: string, enabled = true) =>
    useQuery({
      queryKey: ['approval/detail', userId, id],
      queryFn: ({ signal }) => getApprovalDetail(id, signal),
      enabled: !!userId && !!id && enabled,
      refetchInterval: (query) => (query.state.data?.status === 'APPROVED' ? 2_000 : 30_000),
    });
  return { useListApprovals, useDetailApproval };
};
