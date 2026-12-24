import { Text } from 'react-native';
import { FeatureButton } from './FeatureControls';
import { DetailSection } from './DetailSection';
export function PushTestControl() {
  return (
    <DetailSection title="Pengaturan notifikasi">
      <Text className="text-sm leading-6 text-slate-600">
        Tes push FCM ini tersedia pada APK Android di HP. Buka Profil pada aplikasi Android untuk
        menjadwalkan tes 30 detik.
      </Text>
      <FeatureButton label="Tes push notifikasi (Android)" disabled onPress={() => undefined} />
    </DetailSection>
  );
}
