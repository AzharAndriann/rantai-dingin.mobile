import { Platform } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';
export function batchPhotoFormData(asset: ImagePickerAsset): FormData {
  const mime = asset.file?.type || asset.mimeType || 'image/jpeg';
  const size = asset.file?.size ?? asset.fileSize;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime))
    throw new Error('Gunakan foto JPEG, PNG, atau WebP.');
  if (size !== undefined && (size <= 0 || size > 5 * 1024 * 1024))
    throw new Error('Ukuran foto harus lebih dari 0 dan maksimal 5 MB.');
  const form = new FormData();
  const name =
    asset.fileName ||
    asset.file?.name ||
    'batch.' + (mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg');
  if (Platform.OS === 'web') {
    if (!asset.file)
      throw new Error('File foto browser tidak tersedia. Pilih ulang foto dari perangkat.');
    form.append('file', asset.file, name);
  } else {
    // React Native FormData uploads a URI descriptor rather than a browser File.
    form.append('file', { uri: asset.uri, name, type: mime } as unknown as Blob);
  }
  return form;
}
