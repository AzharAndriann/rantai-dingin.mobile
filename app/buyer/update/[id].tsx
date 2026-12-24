import { Redirect, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useBuyerModule } from '@/api/buyer';
import { FeaturePage } from '@/components/FeaturePage';
import { BuyerEditor } from '@/components/BuyerEditor';
import { QueryFeedback } from '@/components/QueryFeedback';
export default function EditBuyer() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const params = useLocalSearchParams<{ id: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const { useDetailBuyer } = useBuyerModule();
  const detail = useDetailBuyer(id);
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage title="Ubah pembeli" backTo="/buyer">
      {detail.data ? (
        <BuyerEditor item={detail.data} />
      ) : (
        <QueryFeedback
          loading={!!id && detail.isPending}
          error={detail.error}
          empty="Pembeli tidak ditemukan."
          retry={detail.refetch}
        />
      )}
    </FeaturePage>
  );
}
