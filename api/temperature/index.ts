import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { loadAllOptions } from '../options';
import { apiRequest } from '../request';
import { refreshWorkspace } from '../resource';
import type { Room } from '../room/types';
import type { ManualTemperatureInput, ManualTemperatureResult } from './types';
export const useTemperatureModule = () => {
  const client = useQueryClient();
  const userId = useAuth((state) => state.session?.user.id);
  const useRooms = () =>
    useQuery({
      queryKey: ['temperature/options', userId],
      enabled: !!userId,
      queryFn: ({ signal }) => loadAllOptions<Room>('/api/rooms', signal),
    });
  const useRecord = () =>
    useMutation({
      mutationFn: (input: ManualTemperatureInput) =>
        apiRequest(() =>
          axiosClient.post<ManualTemperatureResult>(
            '/api/rooms/' + encodeURIComponent(input.roomId) + '/readings',
            { temp_c: input.tempC, ...(input.note ? { note: input.note } : {}) },
            { timeout: 45_000 },
          ),
        ),
      retry: false,
      onSuccess: async () => {
        await refreshWorkspace(client, 'room-admin');
        await client.invalidateQueries({ queryKey: ['temperature/options'] });
      },
    });
  return { useRooms, useRecord };
};
