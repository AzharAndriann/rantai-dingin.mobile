import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosClient } from '@/lib/axiosClient';
import { useAuth } from '@/lib/auth';
import { apiRequest, ApiRequestError } from '../request';
import { resourcePage, refreshWorkspace, useResourceModule } from '../resource';
import { accessConfig } from '../access';
import { checkedApproval } from '../approval/validation';
import { checkedOffer, checkedOfferInput } from './validation';
import type { Approval } from '../approval/types';
import type { Batch } from '../batch/types';
import type { Buyer } from '../buyer/types';
import type { OfferDetail, OfferPayload } from './types';
async function allOptions<T extends { id: string }>(
  path: string,
  signal: AbortSignal,
  search?: string,
) {
  const items = new Map<string, T>();
  let expected: number | undefined;
  for (let page = 1; ; page++) {
    const result = await resourcePage<T>(path, { page, page_size: 100, search }, signal);
    if (result.meta.total > 10000 || (expected !== undefined && expected !== result.meta.total))
      throw new ApiRequestError(
        'Pilihan terlalu banyak atau data berubah. Perbarui data untuk melanjutkan.',
        409,
      );
    expected = result.meta.total;
    for (const item of result.data) items.set(item.id, item);
    if (page >= result.meta.total_page) {
      if (items.size !== expected)
        throw new ApiRequestError('Pilihan belum lengkap. Perbarui data.', 409);
      return [...items.values()];
    }
    if (!result.data.length) throw new ApiRequestError('Halaman pilihan tidak lengkap.', 502);
  }
}
export const saveOfferDraft = (input: { id?: string; values: OfferPayload }) => {
  const config = accessConfig();
  if (input.id) throw new ApiRequestError('Buat draf baru untuk mengganti penawaran.', 400);
  const values = checkedOfferInput(input.values);
  return apiRequest(() => axiosClient.post<OfferDetail>('/api/offers', values, config)).then(
    (item) => checkedOffer(item, 'write'),
  );
};
export const requestOfferSend = (input: { id: string; reason: string }) => {
  const config = accessConfig();
  const reason = input.reason.trim();
  if (reason.length < 5 || reason.length > 2000)
    throw new ApiRequestError('Alasan pengiriman harus 5–2000 karakter.', 400);
  return apiRequest(() =>
    axiosClient.post<Approval>(
      '/api/offers/' + encodeURIComponent(input.id) + '/request-send',
      { reason },
      config,
    ),
  ).then(checkedApproval);
};
export const useOfferModule = () => {
  const resource = useResourceModule<OfferDetail, OfferPayload>('offer', '/api/offers', {
    validate: checkedOffer,
    save: saveOfferDraft,
  });
  const client = useQueryClient();
  const id = useAuth((state) => state.session?.user.id);
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const useOptions = () =>
    useQuery({
      queryKey: ['offer/options', id],
      enabled: manager,
      queryFn: async ({ signal }) => {
        const [batches, buyers] = await Promise.all([
          allOptions<Batch>('/api/batches', signal, 'IN_STORAGE'),
          allOptions<Buyer>('/api/buyers', signal),
        ]);
        return { batches, buyers };
      },
    });
  const useRequestSend = () =>
    useMutation({
      mutationFn: requestOfferSend,
      retry: false,
      onSuccess: () => refreshWorkspace(client, 'offer'),
    });
  return { ...resource, useOptions, useRequestSend };
};
