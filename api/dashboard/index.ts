import { useQuery } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { ApiRequestError, apiRequest } from '../request';
import type { DashboardOverview } from './types';

export const getDashboard = async (signal?: AbortSignal) => {
  const data = await apiRequest(() =>
    axiosClient.get<DashboardOverview>('/api/dashboard', { signal }),
  );
  const summary = data?.summary;
  const counts = summary?.room_status_counts;
  if (
    !summary ||
    !counts ||
    typeof data.generated_at !== 'string' ||
    !Number.isFinite(Date.parse(data.generated_at)) ||
    ![
      summary.active_batches,
      summary.pending_approvals,
      summary.unestimated_batches,
      counts.green,
      counts.yellow,
      counts.red,
    ].every((value) => Number.isSafeInteger(value) && value >= 0) ||
    !Number.isFinite(summary.stock_kg) ||
    summary.stock_kg < 0 ||
    !Array.isArray(data.rooms) ||
    !Array.isArray(data.stock_by_species) ||
    !Array.isArray(data.top_risk_batches) ||
    typeof data.note !== 'string' ||
    data.rooms.some(
      (room) =>
        !room ||
        typeof room.id !== 'string' ||
        typeof room.name !== 'string' ||
        !['GREEN', 'YELLOW', 'RED'].includes(room.status) ||
        typeof room.reading_stale !== 'boolean' ||
        (room.latest_reading !== null &&
          (!room.latest_reading ||
            !Number.isFinite(room.latest_reading.temp_c) ||
            typeof room.latest_reading.recorded_at !== 'string')),
    ) ||
    data.stock_by_species.some(
      (item) =>
        !item ||
        typeof item.species_id !== 'string' ||
        typeof item.species_name !== 'string' ||
        !Number.isFinite(item.weight_kg) ||
        !Number.isSafeInteger(item.batch_count),
    ) ||
    data.top_risk_batches.some(
      (item) =>
        !item ||
        typeof item.id !== 'string' ||
        typeof item.code !== 'string' ||
        typeof item.species?.name !== 'string' ||
        typeof item.room?.name !== 'string' ||
        !Number.isFinite(item.weight_kg) ||
        (item.remaining_hours !== null && !Number.isFinite(item.remaining_hours)),
    )
  )
    throw new ApiRequestError('Respons dashboard tidak sesuai kontrak backend.', 502);
  return data;
};

export const useDashboardModule = () => {
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const useOverview = (enabled = true) =>
    useQuery({
      queryKey: ['dashboard/overview', userId],
      queryFn: ({ signal }) => getDashboard(signal),
      enabled: manager && !!userId && enabled,
      refetchInterval: 30_000,
    });
  return { useOverview };
};
