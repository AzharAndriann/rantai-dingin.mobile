import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MetaResponse } from '@/api/base';

interface PaginationProps<T> {
    meta?: MetaResponse;
    query: T;
    setQuery: React.Dispatch<React.SetStateAction<T>>;
}

export default function Pagination<
    T extends { page?: number; page_size?: number }
>({
    meta,
    query,
    setQuery,
}: PaginationProps<T>) {
    const page = query.page ?? 1;
    const pageSize = query.page_size ?? 10;

    const total = meta?.total ?? 0;
    const totalPage = Math.max(1, Math.ceil(total / pageSize));

    const pageSizes = [10, 20, 50, 100];

    const changePage = (newPage: number) => {
        if (newPage < 1 || newPage > totalPage) return;

        setQuery((prev) => ({
            ...prev,
            page: newPage,
        }));
    };

    const changePageSize = (size: number) => {
        setQuery((prev) => ({
            ...prev,
            page: 1,
            page_size: size,
        }));
    };

    const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const end = Math.min(page * pageSize, total);

    return (
        <View className="gap-4 px-4 py-4">
            <Text className="text-center text-sm text-gray-500">
                Menampilkan {start} - {end} dari {total} data
            </Text>

            {/* Page Size */}
            <View className="flex-row items-center justify-center gap-2">
                <Text className="text-sm text-gray-600">
                    Per halaman:
                </Text>

                {pageSizes.map((size) => (
                    <TouchableOpacity
                        key={size}
                        onPress={() => changePageSize(size)}
                        className={`rounded-lg border px-3 py-2 ${
                            pageSize === size
                                ? 'border-blue-600 bg-blue-600'
                                : 'border-gray-300 bg-white'
                        }`}
                    >
                        <Text
                            className={`text-sm font-medium ${
                                pageSize === size
                                    ? 'text-white'
                                    : 'text-gray-700'
                            }`}
                        >
                            {size}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Pagination */}
            <View className="flex-row items-center justify-center gap-4">
                <TouchableOpacity
                    disabled={page <= 1}
                    onPress={() => changePage(page - 1)}
                    className={`rounded-lg border border-gray-300 p-2 ${
                        page <= 1 ? 'opacity-30' : ''
                    }`}
                >
                    <Ionicons
                        name="chevron-back"
                        size={20}
                        color="#374151"
                    />
                </TouchableOpacity>

                <Text className="text-sm font-semibold text-gray-800">
                    {page} / {totalPage}
                </Text>

                <TouchableOpacity
                    disabled={page >= totalPage}
                    onPress={() => changePage(page + 1)}
                    className={`rounded-lg border border-gray-300 p-2 ${
                        page >= totalPage ? 'opacity-30' : ''
                    }`}
                >
                    <Ionicons
                        name="chevron-forward"
                        size={20}
                        color="#374151"
                    />
                </TouchableOpacity>
            </View>
        </View>
    );
}