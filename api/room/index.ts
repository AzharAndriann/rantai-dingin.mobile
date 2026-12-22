import { axiosClient } from "@/lib/axiosClient";
import { ApiListResponse } from "../base";
import { Room } from "./types";
import { useQuery } from "@tanstack/react-query";

export const getRooms = async (query?: any): Promise<ApiListResponse<Room>> =>
  await axiosClient
    .get<ApiListResponse<Room>>('/api/rooms', { params: query })
    .then((res) => res.data);

export const useRoomModule = () => {
    const useListRooms = (query: any) => {
        const { data, isLoading, isRefetching, refetch, isError, error } = useQuery({
            queryKey: ['room/list', query],
            queryFn: () => getRooms(query),
        });

        return { data, isLoading, isRefetching, refetch, isError, error };
    };

    return { useListRooms };
}