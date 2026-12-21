import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Buyer, BuyerPayload, BuyerQuery } from './types';
import { axiosClient } from '@/lib/axiosClient';
import { AxiosError } from 'axios';
import { ApiListResponse, ApiSingleResponse } from '../base';

// fetch func
export const getBuyers = async (query?: BuyerQuery): Promise<ApiListResponse<Buyer>> =>
  await axiosClient
    .get<ApiListResponse<Buyer>>('/api/buyers', { params: query })
    .then((res) => res.data);

export const getBuyerDetail = async (id: string): Promise<ApiSingleResponse<Buyer>> =>
  await axiosClient
    .get<ApiSingleResponse<Buyer>>(`/api/buyers/${id}`)
    .then((res) => res.data);


// api hook
export const useBuyerModule = () => {
  const queryClient = useQueryClient();

  const useListBuyers = (query: BuyerQuery) => {
    const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
      queryKey: ['buyer/list', query],
      queryFn: () => getBuyers(query),
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useDetailBuyer = (id: string) => {
    const { data, isLoading, isRefetching, refetch, isError, error  } = useQuery({
      queryKey: ['buyer/detail', id],
      queryFn: () => getBuyerDetail(id),
    });

    return { data, isLoading, isRefetching, refetch, isError, error };
  };

  const useCreateBuyer = () => {
    const { mutate, isPending } = useMutation({
      mutationFn: (payload: BuyerPayload) => axiosClient.post('/api/buyers', payload),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['buyer/list'] });
      },
      onError(error: AxiosError<{ message: string }>) {},
    });

    return { mutate, isPending };
  };

  const useUpdateBuyer = (id: string) => {
    const { mutate, isPending } = useMutation({
      mutationFn: (payload: BuyerPayload) => axiosClient.patch(`/api/buyers/${id}`, payload),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['buyer/list'] });
        queryClient.invalidateQueries({ queryKey: ['buyer/detail', id] });
      },
      onError(error: AxiosError<{ message: string }>, variables: BuyerPayload) {
        console.log('Failed to update buyer:', error.message);
        console.log('Payload: ', variables);
      },
    });

    return { mutate, isPending };
  };

  const useDeleteBuyer = () => {
    const { mutate, isPending } = useMutation({
      mutationFn: (id: string) => axiosClient.delete(`/api/buyers/${id}`),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['buyer/list'] });
        queryClient.invalidateQueries({ queryKey: ['buyer/detail'] });
      },
      onError(error: AxiosError<{ message: string }>) {},
    });

    return { mutate, isPending };
  };

  return {
    useListBuyers,
    useDetailBuyer,
    useCreateBuyer,
    useUpdateBuyer,
    useDeleteBuyer,
  };
};
