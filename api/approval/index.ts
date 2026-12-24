import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest, checkedListPage } from '../request';
import type { ApiListResponse } from '../base';
import type { Approval, ApprovalDetail, ApprovalQuery, ApprovalDecisionPayload } from './types';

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
  const client = useQueryClient();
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
  const refreshDecision = () =>
    Promise.all(
      [
        'approval/list',
        'dashboard/overview',
        'approval/detail',
        'approvals',
        'batch/list',
        'batch/detail',
        'batches',
        'offer/list',
        'offer/detail',
        'offers',
        'email-deliveries',
        'delivery/list',
        'delivery/detail',
        'room/list',
        'rooms',
        'room-readings',
        'activity',
        'activity/source',
        'activity/detail',
        'notifications',
      ].map((key) => client.invalidateQueries({ queryKey: [key] })),
    );

  const useDecideApproval = (id: string) =>
    useMutation({
      mutationKey: ['approval/decision', userId, id],
      mutationFn: (payload: ApprovalDecisionPayload) =>
        apiRequest(() =>
          axiosClient.post<Approval>(
            '/api/approvals/' + encodeURIComponent(id) + '/' + payload.decision,
            payload.decision === 'reject' ? { reason: payload.reason?.trim() } : {},
            { timeout: 150_000 },
          ),
        ),
      retry: false,
      onSuccess: async (result) => {
        client.setQueryData<ApprovalDetail>(['approval/detail', userId, id], (current) =>
          current ? { ...current, ...result } : current,
        );
        await refreshDecision();
      },
      onError: () => refreshDecision(),
    });
  return { useListApprovals, useDetailApproval, useDecideApproval };
};
