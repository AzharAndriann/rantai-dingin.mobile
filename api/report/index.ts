import { useQuery } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { assertSessionAccess } from '@/lib/access';
import type { ReportPeriod } from '@/lib/report-period';
import { apiRequest } from '../request';
import { loadReport } from './load';

export async function getReport(period: ReportPeriod | null, signal?: AbortSignal) {
  assertSessionAccess(useAuth.getState().session);
  return loadReport(period, (path) => apiRequest(() => axiosClient.get<unknown>(path, { signal })));
}

export function useReport(period: ReportPeriod | null) {
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  return useQuery({
    queryKey: ['reports', userId, period],
    queryFn: ({ signal }) => getReport(period, signal),
    enabled: manager && !!userId,
  });
}
