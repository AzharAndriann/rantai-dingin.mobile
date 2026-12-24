import { useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { apiRequest } from '../request';
import { refreshWorkspace, useResourceModule } from '../resource';
import type { EmailDelivery } from './types';
export const useDeliveryModule = () => {
  const resource = useResourceModule<EmailDelivery, never>('delivery', '/api/email-deliveries');
  const client = useQueryClient();
  const useAction = () =>
    useMutation({
      mutationFn: (input: { id: string; action: 'retry' | 'cancel' }) =>
        apiRequest(() =>
          axiosClient.post<EmailDelivery>(
            '/api/email-deliveries/' + encodeURIComponent(input.id) + '/' + input.action,
          ),
        ),
      retry: false,
      onSuccess: () => refreshWorkspace(client, 'delivery'),
    });
  return { ...resource, useAction };
};
