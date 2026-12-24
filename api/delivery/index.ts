import { useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { accessConfig } from '../access';
import { checkedDelivery } from './validation';
import { apiRequest } from '../request';
import { refreshWorkspace, useResourceModule } from '../resource';
import type { EmailDelivery } from './types';
export const runDeliveryAction = (input: { id: string; action: 'retry' | 'cancel' }) => {
  const config = accessConfig();
  return apiRequest(() =>
    axiosClient.post<EmailDelivery>(
      '/api/email-deliveries/' + encodeURIComponent(input.id) + '/' + input.action,
      {},
      config,
    ),
  ).then(checkedDelivery);
};
export const useDeliveryModule = () => {
  const resource = useResourceModule<EmailDelivery, never>('delivery', '/api/email-deliveries', {
    validate: checkedDelivery,
  });
  const client = useQueryClient();
  const useAction = () =>
    useMutation({
      mutationFn: runDeliveryAction,
      retry: false,
      onSuccess: () => refreshWorkspace(client, 'delivery'),
    });
  return { ...resource, useAction };
};
