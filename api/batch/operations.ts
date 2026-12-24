import type { AxiosInstance } from 'axios';
import { ApiRequestError } from '../../lib/request-error';
import type { Session } from '../../lib/types';
import type { BatchPayload } from './types';

export type BatchWriteInput = Omit<BatchPayload, 'photo_key'> & { formData?: FormData };
export type BatchEditInput = BatchWriteInput & { id: string };
export class BatchSaveError extends ApiRequestError {
  constructor(
    error: unknown,
    public readonly phase: 'photo' | 'batch',
  ) {
    super(
      error instanceof Error ? error.message : 'Penyimpanan batch gagal.',
      error instanceof ApiRequestError ? error.status : undefined,
      error instanceof ApiRequestError ? error.kind : undefined,
    );
  }
  override get uncertain() {
    return this.phase === 'batch' && super.uncertain;
  }
}

export function createBatchOperations(client: AxiosInstance, getSession: () => Session | null) {
  const active = new Set<string>();
  async function write(
    input: BatchWriteInput | BatchEditInput,
    edit: boolean,
  ): Promise<{ id: string }> {
    const session = getSession();
    if (!session || !['MANAGER', 'STAFF'].includes(session.user.role))
      throw new ApiRequestError('Silakan login kembali.', 401);
    const id = 'id' in input ? input.id : undefined;
    const key = session.token + (edit ? '/edit/' + id : '/create');
    if (active.has(key)) throw new ApiRequestError('Penyimpanan batch masih diproses.', 409);
    active.add(key);
    let phase: 'photo' | 'batch' = 'photo';
    const config = { headers: { Authorization: 'Bearer ' + session.token } };
    try {
      let photoKey: string | undefined;
      if (input.formData) {
        const photo = (
          await client.post<{ photo_key: string }>('/api/batches/photo', input.formData, {
            ...config,
            timeout: 45_000,
          })
        ).data;
        if (
          !photo ||
          typeof photo.photo_key !== 'string' ||
          !photo.photo_key.startsWith(session.user.coop_id + '/') ||
          photo.photo_key.length > 500
        )
          throw new ApiRequestError(
            'Respons unggah foto tidak valid. Pilih ulang foto lalu coba lagi.',
            502,
          );
        photoKey = photo.photo_key;
      }
      if (getSession()?.token !== session.token)
        throw new ApiRequestError('Sesi berubah. Silakan buka kembali formulir.', 401);
      const values = {
        code: input.code,
        fisherman_name: input.fisherman_name,
        weight_kg: input.weight_kg,
        species_id: input.species_id,
        room_id: input.room_id,
        received_at: input.received_at,
        ...(photoKey !== undefined ? { photo_key: photoKey } : {}),
      };
      phase = 'batch';
      const result: unknown = (
        edit
          ? await client.patch('/api/batches/' + encodeURIComponent(id!), values, config)
          : await client.post('/api/batches', values, config)
      ).data;
      if (
        !result ||
        typeof result !== 'object' ||
        typeof (result as { id?: unknown }).id !== 'string' ||
        !(result as { id: string }).id ||
        (edit && (result as { id: string }).id !== id)
      )
        throw new ApiRequestError(
          'Respons penyimpanan tidak valid. Periksa daftar batch sebelum mengulang.',
          502,
        );
      return result as { id: string };
    } catch (error) {
      throw new BatchSaveError(error, phase);
    } finally {
      active.delete(key);
    }
  }
  return {
    create: (input: BatchWriteInput) => write(input, false),
    edit: (input: BatchEditInput) => write(input, true),
  };
}
