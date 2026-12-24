import { useQuery } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest } from '../request';
import { accessConfig } from '../access';
import { checkedBuyer, checkedBuyerInput } from './validation';
import { resourcePage, useResourceModule } from '../resource';
import { loadAllOptions } from '../options';
import type { Species } from '../batch/types';
import type { Buyer, BuyerPayload, BuyerQuery } from './types';
export const getBuyers = async (query: BuyerQuery = {}) => {
  accessConfig();
  const page = await resourcePage<Buyer>('/api/buyers', query);
  return { ...page, data: page.data.map(checkedBuyer) };
};
export const getBuyerDetail = (id: string) =>
  apiRequest(() =>
    axiosClient.get<Buyer>('/api/buyers/' + encodeURIComponent(id), accessConfig()),
  ).then(checkedBuyer);
export const saveBuyer = (input: { id?: string; values: BuyerPayload }) => {
  const config = accessConfig();
  const values = checkedBuyerInput(input.values);
  return apiRequest(() =>
    input.id
      ? axiosClient.patch<Buyer>('/api/buyers/' + encodeURIComponent(input.id), values, config)
      : axiosClient.post<Buyer>('/api/buyers', values, config),
  ).then(checkedBuyer);
};
export const deleteBuyer = (id: string) =>
  apiRequest(() =>
    axiosClient.delete<{ success: boolean }>(
      '/api/buyers/' + encodeURIComponent(id),
      accessConfig(),
    ),
  );
export const useBuyerModule = () => {
  const resource = useResourceModule<Buyer, BuyerPayload>('buyer', '/api/buyers', {
    validate: checkedBuyer,
    save: saveBuyer,
    remove: deleteBuyer,
  });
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
