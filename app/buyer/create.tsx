import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { FeaturePage } from '@/components/FeaturePage';
import { BuyerEditor } from '@/components/BuyerEditor';
export default function CreateBuyer() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      title="Tambah pembeli"
      backTo="/buyer"
      subtitle="Simpan kontak serta minat jenis ikan untuk penawaran."
    >
      <BuyerEditor item={null} />
    </FeaturePage>
  );
}
