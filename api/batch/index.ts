import { axiosClient } from "@/lib/axiosClient";
import { ApiListResponse } from "../base";
import { Species, SpeciesQuery } from "./types";
import { useQuery, useQueryClient } from "@tanstack/react-query";

// fetch func

// Species
export const getSpecies = async (query?: SpeciesQuery): Promise<ApiListResponse<Species>> =>
  await axiosClient
    .get<ApiListResponse<Species>>('/api/batches/species', { params: query })
    .then((res) => res.data);

// api hook
export const useBatchModule = () => {
    const queryClient = useQueryClient();

    const useListSpecies = (query: SpeciesQuery) => {
        const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
          queryKey: ['species/list', query],
          queryFn: () => getSpecies(query),
        });
    
        return { data, isLoading, isRefetching, refetch, isError, error };
      };

    return { useListSpecies };
}