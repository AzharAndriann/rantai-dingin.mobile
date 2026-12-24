import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest, checkedListPage, ApiRequestError } from '../request';
import { accessConfig } from '../access';
import { checkedApproval, decisionBody } from './validation';
import type { ApiListResponse } from '../base';
import type { Approval, ApprovalDetail, ApprovalQuery, ApprovalDecisionPayload } from './types';

export const getApprovals = async (query: ApprovalQuery, signal?: AbortSignal) => {
  const page = checkedListPage(
    await apiRequest(() =>
      axiosClient.get<ApiListResponse<Approval>>('/api/approvals', {
        ...accessConfig(false),
        params: query,
        signal,
      }),
    ),
    query.page ?? 1,
  );
  return { ...page, data: page.data.map(checkedApproval) };
};
export const getApprovalDetail = (id: string, signal?: AbortSignal) =>
  apiRequest(() =>
    axiosClient.get<ApprovalDetail>('/api/approvals/' + encodeURIComponent(id), {
      ...accessConfig(false),
      signal,
    }),
  ).then(checkedApproval);

export const decideApproval = (id: string, payload: ApprovalDecisionPayload) => {
  const config = accessConfig();
  const body = decisionBody(payload);
  return apiRequest(() =>
    axiosClient.post<Approval>(
      '/api/approvals/' + encodeURIComponent(id) + '/' + payload.decision,
      body,
      { ...config, timeout: 150_000 },
    ),
  ).then(checkedApproval);
};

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
      refetchInterval: (query) =>
        query.state.error instanceof ApiRequestError &&
        [401, 403, 404].includes(query.state.error.status ?? 0)
          ? false
          : query.state.data?.status === 'APPROVED'
            ? 2_000
            : 30_000,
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
      mutationFn: (payload: ApprovalDecisionPayload) => decideApproval(id, payload),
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
