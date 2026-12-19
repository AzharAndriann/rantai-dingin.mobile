import type { ImagePickerAsset } from 'expo-image-picker';
import type { Fetcher } from './http';

export type PhotoAsset = Pick<ImagePickerAsset, 'uri' | 'mimeType' | 'fileSize'>;
export type PhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';
const MAX_BYTES = 5 * 1024 * 1024;

export async function uploadBatchPhoto(
  asset: PhotoAsset,
  {
    requestUpload,
    fetcher = fetch,
  }: {
    requestUpload: (mime: PhotoMime) => Promise<{ key: string; upload_url: string }>;
    fetcher?: Fetcher;
  },
): Promise<string> {
  const mime =
    asset.mimeType ??
    (/\.png(?:\?|$)/i.test(asset.uri)
      ? 'image/png'
      : /\.webp(?:\?|$)/i.test(asset.uri)
        ? 'image/webp'
        : 'image/jpeg');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime))
    throw new Error('Gunakan foto JPEG, PNG, atau WebP.');
  if ((asset.fileSize ?? 0) > MAX_BYTES) throw new Error('Ukuran foto maksimal 5 MB.');

  const local = await fetcher(asset.uri);
  const body = await local.blob();
  if (!body.size || body.size > MAX_BYTES)
    throw new Error('Foto harus berisi data dan maksimal 5 MB.');
  const upload = await requestUpload(mime as PhotoMime);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await fetcher(upload.upload_url, {
      method: 'PUT',
      headers: { 'Content-Type': mime },
      body,
      signal: controller.signal,
    });
    if (!response.ok)
      throw new Error('Unggah foto gagal. Periksa konfigurasi penyimpanan backend dan coba lagi.');
    return upload.key;
  } finally {
    clearTimeout(timeout);
  }
}
