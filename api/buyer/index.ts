import { useQuery } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest } from '../request';
import { resourcePage, useResourceModule } from '../resource';
import { loadAllOptions } from '../options';
import type { Species } from '../batch/types';
import type { Buyer, BuyerPayload, BuyerQuery } from './types';
export const getBuyers = (query: BuyerQuery = {}) => resourcePage<Buyer>('/api/buyers', query);
export const getBuyerDetail = (id: string) =>
  apiRequest(() => axiosClient.get<Buyer>('/api/buyers/' + encodeURIComponent(id)));
export const useBuyerModule = () => {
  const resource = useResourceModule<Buyer, BuyerPayload>('buyer', '/api/buyers');
  const userId = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const useSpeciesOptions = () =>
    useQuery({
      queryKey: ['buyer/species-options', userId],
      enabled: manager,
      queryFn: ({ signal }) => loadAllOptions<Species>('/api/batches/species', signal),
    });
  return {
    useListBuyers: resource.useList,
    useDetailBuyer: resource.useDetail,
    useSaveBuyer: resource.useSave,
    useDeleteBuyer: resource.useRemove,
    useSpeciesOptions,
  };
};
