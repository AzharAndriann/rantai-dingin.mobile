import { Redirect, router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton } from '@/components/FeatureControls';
export default function Manage() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      backTo="/profil"
      title="Kelola data"
      subtitle="Pengaturan data koperasi untuk pengelola."
    >
      <FeatureButton label="Pengguna dan peran" onPress={() => router.push('/manage/users')} />
      <FeatureButton label="Ruang pendingin" onPress={() => router.push('/manage/rooms')} />
      <FeatureButton
        label="Jenis ikan dan parameter"
        onPress={() => router.push('/manage/species')}
      />
    </FeaturePage>
  );
}
