import { apiRequest } from '../request';
import { refreshWorkspace, resourcePage } from '../resource';
import { axiosClient } from '@/lib/axiosClient';
import { ApiListResponse } from '../base';
import { Batch, BatchPhoto, BatchQuery, Species, SpeciesQuery, type StockFilters } from './types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { getStockOptions, getStockSnapshot, stockServerSearch } from './stock';
import { createBatchOperations } from './operations';
import { checkedBatchDetail, checkedBatchPhoto } from './validation';
const batchOperations = createBatchOperations(axiosClient, () => useAuth.getState().session);

function useStopInactiveStock(enabled: boolean, search: string, userId: string | undefined) {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) {
      void client.cancelQueries({ queryKey: ['batch/list', 'stock', userId, search], exact: true });
      void client.cancelQueries({ queryKey: ['batch/filter-options', userId], exact: true });
    }
  }, [enabled, search, userId, client]);
}

export const getSpecies = (
  query: SpeciesQuery = {},
  signal?: AbortSignal,
): Promise<ApiListResponse<Species>> => resourcePage('/api/batches/species', query, signal);
export const getBatches = (
  query: BatchQuery = {},
  signal?: AbortSignal,
): Promise<ApiListResponse<Batch>> => resourcePage('/api/batches', query, signal);
export const getBatchDetail = (id: string, signal?: AbortSignal) =>
  apiRequest(() =>
    axiosClient.get<Batch>('/api/batches/' + encodeURIComponent(id), { signal }),
  ).then(checkedBatchDetail);
export const getBatchPhoto = (id: string, signal?: AbortSignal) =>
  apiRequest(() =>
    axiosClient.get<BatchPhoto>('/api/batches/' + encodeURIComponent(id) + '/photo', { signal }),
  ).then(checkedBatchPhoto);

// api hook
export const useBatchModule = () => {
  const queryClient = useQueryClient();
  const userId = useAuth((state) => state.session?.user.id);

  const useAssessQuality = (id: string) =>
    useMutation({
      mutationFn: () =>
        apiRequest(() =>
          axiosClient.post<Batch>(
            '/api/batches/' + encodeURIComponent(id) + '/assess-quality',
            {},
            { timeout: 150_000 },
          ),
        ),
      retry: false,
      onSuccess: () => refreshWorkspace(queryClient, 'batch'),
      onError: () => refreshWorkspace(queryClient, 'batch'),
    });
  const useStockBatches = (filters: Pick<StockFilters, 'search' | 'status'>, enabled = true) => {
    const serverSearch = stockServerSearch(filters.search, filters.status);
    const result = useQuery({
      queryKey: ['batch/list', 'stock', userId, serverSearch],
      queryFn: ({ signal }) => getStockSnapshot(serverSearch, signal),
      enabled: !!userId && enabled,
      refetchOnMount: 'always',
    });
    useStopInactiveStock(enabled, serverSearch, userId);
    return result;
  };
  const useStockFilterOptions = (enabled = true) =>
    useQuery({
      queryKey: ['batch/filter-options', userId],
      queryFn: ({ signal }) => getStockOptions(signal),
      enabled: !!userId && enabled,
    });

  const useListSpecies = (query: SpeciesQuery) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['species/list', userId, query],
      queryFn: ({ signal }) => getSpecies(query, signal),
      enabled: !!userId,
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useListBatches = (query: BatchQuery) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['batch/list', userId, query],
      queryFn: ({ signal }) => getBatches(query, signal),
      enabled: !!userId,
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useDetailBatch = (id: string) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['batch/detail', id, userId],
      queryFn: ({ signal }) => getBatchDetail(id, signal),
      enabled: !!userId && !!id,
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const usePhotoBatch = (id: string) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['batch/photo', id, userId],
      queryFn: ({ signal }) => getBatchPhoto(id, signal),
      enabled: !!userId && !!id,
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useCreateBatch = () =>
    useMutation({
      mutationFn: batchOperations.create,
      retry: false,
      onSuccess: () => refreshWorkspace(queryClient, 'batch'),
    });
  const useEditBatch = () =>
    useMutation({
      mutationFn: batchOperations.edit,
      retry: false,
      onSuccess: () => refreshWorkspace(queryClient, 'batch'),
      onError: () => refreshWorkspace(queryClient, 'batch'),
    });

  return {
    useAssessQuality,
    useStockBatches,
    useStockFilterOptions,
    useListSpecies,
    useListBatches,
    useDetailBatch,
    usePhotoBatch,
    useCreateBatch,
    useEditBatch,
  };
};
