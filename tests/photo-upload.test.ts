import { expect, test } from 'bun:test';
import { uploadBatchPhoto } from '../lib/photo-upload';
import type { Fetcher } from '../lib/http';

test('uploads to the signed URL without forwarding a bearer token', async () => {
  const calls: { url: unknown; init?: RequestInit }[] = [];
  const fetcher = (async (url, init) => {
    calls.push({ url, init });
    return init?.method === 'PUT'
      ? new Response(null, { status: 200 })
      : new Response(new Blob(['image-content'], { type: 'image/jpeg' }));
  }) as Fetcher;
  const key = await uploadBatchPhoto(
    { uri: 'file:///photo.jpg', mimeType: 'image/jpeg' },
    {
      fetcher,
      requestUpload: async (mime) => {
        expect(mime).toBe('image/jpeg');
        return { key: 'coop/photo.jpg', upload_url: 'https://storage.example/upload' };
      },
    },
  );
  expect(key).toBe('coop/photo.jpg');
  expect(calls[1]?.url).toBe('https://storage.example/upload');
  expect(new Headers(calls[1]?.init?.headers).get('Authorization')).toBeNull();
  expect(new Headers(calls[1]?.init?.headers).get('Content-Type')).toBe('image/jpeg');
});

test('rejects unsupported and oversized photos before requesting a signed URL', async () => {
  const dependencies = {
    requestUpload: async () => {
      throw new Error('must not request upload');
    },
  };
  await expect(
    uploadBatchPhoto({ uri: 'file:///photo.heic', mimeType: 'image/heic' }, dependencies),
  ).rejects.toThrow('JPEG');
  await expect(
    uploadBatchPhoto(
      { uri: 'file:///photo.jpg', mimeType: 'image/jpeg', fileSize: 6 * 1024 * 1024 },
      dependencies,
    ),
  ).rejects.toThrow('maksimal 5 MB');
});
