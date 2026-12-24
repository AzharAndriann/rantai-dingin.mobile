import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { axiosClient } from '@/lib/axiosClient';
import { apiRequest, ApiRequestError } from '../request';
import type { PushTestJob, SchedulePushTest } from './types';
function checkedJob(value: PushTestJob): PushTestJob {
  if (
    !value ||
    typeof value.id !== 'string' ||
    !value.id ||
    ![
      'recorded',
      'scheduled',
      'sending',
      'not_configured',
      'no_devices',
      'sent',
      'partial',
      'failed',
      'unknown',
      'cancelled',
    ].includes(value.status) ||
    typeof value.scheduled_for !== 'string' ||
    !Number.isFinite(Date.parse(value.scheduled_for)) ||
    typeof value.server_time !== 'string' ||
    !Number.isFinite(Date.parse(value.server_time))
  )
    throw new ApiRequestError('Respons penjadwalan push tidak sesuai kontrak backend.', 502);
  return value;
}
export const usePushTestModule = () => {
  const userId = useAuth((state) => state.session?.user.id);
  const useSchedule = () =>
    useMutation({
      mutationFn: (input: SchedulePushTest) =>
        apiRequest(() =>
          axiosClient.post<PushTestJob>(
            '/api/notifications/push-test',
            { device_id: input.device_id },
            { headers: { 'Idempotency-Key': input.idempotency_key }, timeout: 15_000 },
          ),
        ).then(checkedJob),
      retry: false,
    });
  const useStatus = (id: string | null, enabled: boolean) =>
    useQuery({
      queryKey: ['push-test/status', userId, id],
      enabled: !!userId && !!id && enabled,
      queryFn: ({ signal }) =>
        apiRequest(() =>
          axiosClient.get<PushTestJob>('/api/notifications/push-test/' + encodeURIComponent(id!), {
            signal,
          }),
        ).then(checkedJob),
      staleTime: 0,
      refetchInterval: (query) => {
        if (
          query.state.error instanceof ApiRequestError &&
          [401, 403, 404].includes(query.state.error.status ?? 0)
        )
          return false;
        return query.state.data && !['scheduled', 'sending'].includes(query.state.data.status)
          ? false
          : 2_000;
      },
    });
  return { useSchedule, useStatus };
};
