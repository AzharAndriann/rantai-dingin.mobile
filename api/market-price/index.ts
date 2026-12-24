import { useQuery } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest } from '../request';
import { useResourceModule } from '../resource';
import { loadAllOptions } from '../options';
import type { Species } from '../batch/types';
import type { MarketQuote, MarketStatus, SpeciesPrices } from './types';
export const useMarketPriceModule = () => {
  const { useList } = useResourceModule<MarketQuote, never>('market-price', '/api/market-prices', {
    managerOnly: false,
  });
  const userId = useAuth((state) => state.session?.user.id);
  const useStatus = () =>
    useQuery({
      queryKey: ['market-price/status', userId],
      enabled: !!userId,
      queryFn: ({ signal }) =>
        apiRequest(() => axiosClient.get<MarketStatus>('/api/market-prices/status', { signal })),
      refetchInterval: 60_000,
    });
  const useSpeciesOptions = () =>
    useQuery({
      queryKey: ['market-price/species-options', userId],
      enabled: !!userId,
      queryFn: ({ signal }) => loadAllOptions<Species>('/api/batches/species', signal),
    });
  const useSpeciesPrices = (id: string, search: string) =>
    useQuery({
      queryKey: ['market-price/species', userId, id, search],
      enabled: !!userId && !!id,
      queryFn: ({ signal }) =>
        apiRequest(() =>
          axiosClient.get<SpeciesPrices>('/api/market-prices/species/' + encodeURIComponent(id), {
            params: { search: search || undefined },
            signal,
          }),
        ),
    });
  return { useList, useStatus, useSpeciesOptions, useSpeciesPrices };
};
