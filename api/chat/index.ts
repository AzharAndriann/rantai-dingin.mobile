import { isAxiosError, type AxiosResponse } from 'axios';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { expireSession, useAuth } from '@/lib/auth';
import type { ApiListResponse } from '../base';
import type {
  ChatJob,
  ChatMessage,
  ChatQuery,
  ClearChatResponse,
  SendChatPayload,
  SendChatResponse,
} from './types';

export class ChatApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }

  get uncertain() {
    return this.status === undefined || this.status === 408 || this.status >= 500;
  }
}

async function chatRequest<T>(request: () => Promise<AxiosResponse<T>>): Promise<T> {
  const token = useAuth.getState().session?.token;
  try {
    return (await request()).data;
  } catch (error) {
    if (!isAxiosError<{ error?: string }>(error)) throw error;
    const status = error.response?.status;
    if (status === 401 && token) expireSession(token);
    const message = error.response?.data?.error;
    throw new ChatApiError(
      typeof message === 'string'
        ? message
        : status === 403
          ? 'Chat agen hanya tersedia untuk manajer.'
          : status
            ? 'Permintaan chat gagal. Silakan coba lagi.'
            : 'Koneksi terputus atau melewati batas waktu. Periksa koneksi lalu coba lagi.',
      status,
    );
  }
}

function checkedPage<T>(response: ApiListResponse<T>, requestedPage: number) {
  const meta = response?.meta;
  if (
    !Array.isArray(response?.data) ||
    !meta ||
    meta.page !== requestedPage ||
    !Number.isSafeInteger(meta.total) ||
    meta.total < 0 ||
    !Number.isSafeInteger(meta.total_page) ||
    meta.total_page < 0 ||
    !Number.isSafeInteger(meta.page_size) ||
    meta.page_size < 1 ||
    meta.total_page !== Math.ceil(meta.total / meta.page_size)
  )
    throw new ChatApiError('Respons chat tidak sesuai kontrak backend.', 502);
  return response;
}

export const isChatJobActive = (job: ChatJob) => ['QUEUED', 'RUNNING'].includes(job.status);

// fetch func
export const getChatMessages = async (query: ChatQuery, signal?: AbortSignal) =>
  checkedPage(
    await chatRequest(() =>
      axiosClient.get<ApiListResponse<ChatMessage>>('/api/chat', { params: query, signal }),
    ),
    query.page ?? 1,
  );

export const sendChatMessage = (payload: SendChatPayload): Promise<SendChatResponse> =>
  chatRequest(() =>
    axiosClient.post<SendChatResponse>(
      '/api/chat',
      { message: payload.message, async: true },
      { headers: { 'Idempotency-Key': payload.idempotency_key }, timeout: 30_000 },
    ),
  );

export const getChatJob = (id: string, signal?: AbortSignal): Promise<ChatJob> =>
  chatRequest(() =>
    axiosClient.get<ChatJob>('/api/agent-jobs/' + encodeURIComponent(id), { signal }),
  );

export const clearChatHistory = (): Promise<ClearChatResponse> =>
  chatRequest(() => axiosClient.delete<ClearChatResponse>('/api/chat'));

// Recover recent conversation jobs on navigation/relaunch, including failed jobs.
// SYSTEM jobs never become part of the user's conversation.
export async function getRecentChatJobs(userId: string, signal?: AbortSignal): Promise<ChatJob[]> {
  const jobs: ChatJob[] = [];
  let page = 1;
  for (;;) {
    const response = checkedPage(
      await chatRequest(() =>
        axiosClient.get<ApiListResponse<ChatJob>>('/api/agent-jobs', {
          params: { page, page_size: 100 },
          signal,
        }),
      ),
      page,
    );
    jobs.push(...response.data.filter((job) => job.kind === 'CHAT' && job.requester_id === userId));
    if (jobs.length >= 20 || response.meta.page >= response.meta.total_page)
      return jobs.slice(0, 20);
    if (!response.data.length) throw new ChatApiError('Daftar pekerjaan AI tidak lengkap.', 502);
    page += 1;
  }
}

export async function refreshChatEffects(client: QueryClient) {
  await Promise.all(
    [
      'chat/list',
      'chat/jobs',
      'batch/list',
      'batch/detail',
      'buyer/list',
      'buyer/detail',
      'room/list',
      'batches',
      'rooms',
      'room-readings',
      'approvals',
      'activity',
      'notifications',
    ].map((key) => client.invalidateQueries({ queryKey: [key] })),
  );
}

// api hook: follow the same feature module convention as buyer/batch.
export const useChatModule = () => {
  const client = useQueryClient();
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');

  const useListMessages = (enabled = true) =>
    useInfiniteQuery({
      queryKey: ['chat/list', userId],
      initialPageParam: 1,
      queryFn: ({ pageParam, signal }) =>
        getChatMessages({ page: pageParam, page_size: 50 }, signal),
      getNextPageParam: ({ meta }) => (meta.page < meta.total_page ? meta.page + 1 : undefined),
      enabled: manager && enabled,
      refetchInterval: 30_000,
    });

  const useListJobs = (enabled = true) =>
    useQuery({
      queryKey: ['chat/jobs', userId],
      queryFn: ({ signal }) => getRecentChatJobs(userId!, signal),
      enabled: manager && !!userId && enabled,
      refetchOnMount: 'always',
      refetchInterval: (query) => (query.state.data?.some(isChatJobActive) ? 2_000 : 15_000),
    });

  const useDetailJob = (id: string | undefined, enabled = true) =>
    useQuery({
      queryKey: ['chat/job', userId, id],
      queryFn: ({ signal }) => getChatJob(id!, signal),
      enabled: manager && !!id && enabled,
      refetchOnMount: 'always',
      refetchInterval: (query) => {
        if (
          query.state.error instanceof ChatApiError &&
          [401, 403, 404].includes(query.state.error.status ?? 0)
        )
          return false;
        return query.state.data && !isChatJobActive(query.state.data) ? false : 2_000;
      },
    });

  const useSendMessage = () =>
    useMutation({
      mutationFn: sendChatMessage,
      retry: false,
      onSuccess: () => refreshChatEffects(client),
      onError: () => client.invalidateQueries({ queryKey: ['chat/jobs', userId] }),
    });

  const useCancelJob = () =>
    useMutation({
      mutationFn: (id: string) =>
        chatRequest(() =>
          axiosClient.post<ChatJob>('/api/agent-jobs/' + encodeURIComponent(id) + '/cancel'),
        ),
      retry: false,
      onSettled: async () => {
        await Promise.all([
          refreshChatEffects(client),
          client.invalidateQueries({ queryKey: ['chat/job', userId] }),
        ]);
      },
    });

  const useClearHistory = () =>
    useMutation({
      mutationFn: clearChatHistory,
      retry: false,
      onSuccess: async () => {
        // Stop old requests before replacing the conversation cache.
        await Promise.all(
          ['chat/list', 'chat/jobs', 'chat/job'].map((key) =>
            client.cancelQueries({ queryKey: [key, userId] }),
          ),
        );
        client.setQueryData(['chat/list', userId], {
          pages: [{ data: [], meta: { total: 0, total_page: 0, page: 1, page_size: 50 } }],
          pageParams: [1],
        });
        client.setQueryData(['chat/jobs', userId], []);
        client.removeQueries({ queryKey: ['chat/job', userId] });
        await client.invalidateQueries({ queryKey: ['activity'] });
      },
      onError: () => client.invalidateQueries({ queryKey: ['chat/jobs', userId] }),
    });

  return {
    useListMessages,
    useListJobs,
    useDetailJob,
    useSendMessage,
    useCancelJob,
    useClearHistory,
  };
};
