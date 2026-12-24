import type { DefaultOptions } from '@tanstack/react-query';
import { retryRead } from './request-error';
export const applicationQueryOptions: DefaultOptions = {
  queries: { staleTime: 10_000, retry: retryRead, networkMode: 'always' },
  mutations: { retry: false, networkMode: 'always' },
};
