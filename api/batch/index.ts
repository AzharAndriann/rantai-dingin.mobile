import { apiRequest } from '../request';
import { refreshWorkspace } from '../resource';
import { axiosClient } from '@/lib/axiosClient';
import { ApiListResponse, ApiSingleResponse } from '../base';
import {
  Batch,
  BatchPayload,
  BatchPhoto,
  BatchQuery,
  Species,
  SpeciesQuery,
  type StockFilters,
} from './types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { getStockOptions, getStockSnapshot, stockServerSearch } from './stock';

function useStopInactiveStock(enabled: boolean, search: string, userId: string | undefined) {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) {
      void client.cancelQueries({ queryKey: ['batch/list', 'stock', userId, search], exact: true });
      void client.cancelQueries({ queryKey: ['batch/filter-options', userId], exact: true });
    }
  }, [enabled, search, userId, client]);
}

// fetch func

// Species
export const getSpecies = async (query?: SpeciesQuery): Promise<ApiListResponse<Species>> =>
  await axiosClient
    .get<ApiListResponse<Species>>('/api/batches/species', { params: query })
    .then((res) => res.data);

// Batch
export const getBatches = async (query?: BatchQuery): Promise<ApiListResponse<Batch>> =>
  await axiosClient
    .get<ApiListResponse<Batch>>('/api/batches', { params: query })
    .then((res) => res.data);

export const getBatchDetail = async (id: string): Promise<ApiSingleResponse<Batch>> =>
  await axiosClient.get<ApiSingleResponse<Batch>>(`/api/batches/${id}`).then((res) => res.data);

export const getBatchPhoto = async (id: string): Promise<ApiSingleResponse<BatchPhoto>> =>
  await axiosClient
    .get<ApiSingleResponse<BatchPhoto>>(`/api/batches/${id}/photo`)
    .then((res) => res.data);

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
      queryKey: ['species/list', query],
      queryFn: () => getSpecies(query),
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useListBatches = (query: BatchQuery) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['batch/list', query],
      queryFn: () => getBatches(query),
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useDetailBatch = (id: string) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['batch/detail', id],
      queryFn: () => getBatchDetail(id),
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const usePhotoBatch = (id: string) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['batch/photo', id],
      queryFn: () => getBatchPhoto(id),
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useCreateBatch = () => {
    const { mutate, isPending, error } = useMutation({
      mutationFn: async (
        payload: Omit<BatchPayload, 'photo_key'> & {
          formData: FormData;
        },
      ) => {
        const { formData, ...batchPayload } = payload;

        // 1. Upload foto terlebih dahulu
        const photoResponse = await axiosClient.post<BatchPhoto>('/api/batches/photo', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        // 2. Ambil photo_key dari response
        const { photo_key } = photoResponse.data;

        // 3. Create batch menggunakan photo_key
        const response = await axiosClient.post('/api/batches', {
          ...batchPayload,
          photo_key,
        });

        return response.data;
      },
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: ['dashboard/overview'] });
        queryClient.invalidateQueries({ queryKey: ['batch/list'] });
      },
      onError(error: AxiosError<{ message: string }>) {
        console.log('Failed to create batch:', error.request);
        console.log('Failed to create batch:', error.response);
      },
    });

    return { mutate, isPending, error };
  };

  const useEditBatch = () => {
    const { mutate, isPending, error } = useMutation({
      mutationFn: async (
        payload: Omit<BatchPayload, 'photo_key'> & {
          id: string;
          photo_key: string;
          formData?: FormData;
        },
      ) => {
        const { id, formData, photo_key, ...batchPayload } = payload;

        // 1. Gunakan photo_key lama secara default
        let finalPhotoKey = photo_key;

        // 2. Upload foto hanya jika ada foto baru
        if (formData) {
          const photoResponse = await axiosClient.post<BatchPhoto>('/api/batches/photo', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          finalPhotoKey = photoResponse.data.photo_key;
          console.log('New photo uploaded, new photo_key:', finalPhotoKey);
        }

        // 3. Update batch
        const response = await axiosClient.patch(`/api/batches/${id}`, {
          ...batchPayload,
          photo_key: finalPhotoKey,
        });
        console.log('payload: ', {
          ...batchPayload,
          photo_key: finalPhotoKey,
        });
        return response.data;
      },

      onSuccess: (_, variables) => {
        void queryClient.invalidateQueries({ queryKey: ['dashboard/overview'] });
        queryClient.invalidateQueries({
          queryKey: ['batch/list'],
        });

        queryClient.invalidateQueries({
          queryKey: ['batch/detail', variables.id],
        });

        queryClient.invalidateQueries({
          queryKey: ['batch/photo', variables.id],
        });
      },

      onError: (error: AxiosError<{ message: string }>, variables: any) => {
        console.log('Failed to edit batch:', error.response);
        console.log('payload:', variables);
      },
    });

    return { mutate, isPending, error };
  };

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
