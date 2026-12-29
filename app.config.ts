import { existsSync } from 'node:fs';
import type { ExpoConfig } from 'expo/config';

const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID || '285db37d-08a0-40ef-930a-7e7bc07ca2e9';
const googleServicesFile =
  process.env.GOOGLE_SERVICES_JSON?.trim() ||
  (existsSync('./google-services.json') ? './google-services.json' : undefined);
const androidEasBuild =
  process.env.EAS_BUILD === 'true' && process.env.EAS_BUILD_PLATFORM === 'android';

if (androidEasBuild && (!googleServicesFile || !existsSync(googleServicesFile))) {
  throw new Error(
    'Firebase Android belum dikonfigurasi. Upload google-services.json sebagai variable FILE ' +
      'GOOGLE_SERVICES_JSON di environment EAS yang sesuai profil build (development atau preview). ' +
      'File harus berasal dari aplikasi Firebase Android dengan package id.segarlaut.app.',
  );
}
const development = !['preview', 'production'].includes(process.env.EAS_BUILD_PROFILE ?? '');

const config: ExpoConfig = {
  name: 'SegarLaut',
  slug: 'segar-laut',
  version: '0.1.0',
  scheme: 'segarlaut',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  platforms: ['android', 'ios', 'web'],
  web: { bundler: 'metro', output: 'single' },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    'expo-splash-screen',
    'expo-status-bar',
    ['expo-notifications', { color: '#0ea5e9', defaultChannel: 'default' }],
    './plugins/withPushChannelDiagnostics',
    [
      'expo-image-picker',
      {
        photosPermission: 'Izinkan SegarLaut memilih foto batch ikan.',
        cameraPermission: 'Izinkan SegarLaut memotret batch ikan.',
        microphonePermission: false,
      },
    ],
    ['expo-build-properties', { android: { usesCleartextTraffic: development } }],
  ],
  android: {
    package: 'id.segarlaut.app',
    ...(googleServicesFile ? { googleServicesFile } : {}),
  },
  ios: { bundleIdentifier: 'id.segarlaut.app' },
  extra: { eas: { projectId } },
};

export default config;
