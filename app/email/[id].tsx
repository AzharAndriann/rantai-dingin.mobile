import { Text } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useDeliveryModule } from '@/api/delivery';
import { useAuth } from '@/lib/auth';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton } from '@/components/FeatureControls';
import { DetailItem, DetailSection, displayDateTime } from '@/components/DetailSection';
import { ConfirmAction } from '@/components/ConfirmAction';
import { QueryFeedback } from '@/components/QueryFeedback';
export default function DeliveryDetail() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const params = useLocalSearchParams<{ id: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const { useDetail, useAction } = useDeliveryModule();
  const detail = useDetail(id);
  const action = useAction();
  if (!manager) return <Redirect href="/" />;
  const item = detail.data;
  const retryWindow =
    !item?.first_attempt_at ||
    detail.dataUpdatedAt - Date.parse(item.first_attempt_at) < 23 * 60 * 60 * 1000;
  return (
    <FeaturePage backTo="/email" title="Detail pengiriman email">
      {!item ? (
        <QueryFeedback
          loading={!!id && detail.isPending}
          error={detail.error}
          empty="Pengiriman tidak ditemukan."
          retry={detail.refetch}
        />
      ) : (
        <>
          {detail.error && (
            <Text accessibilityRole="alert" className="text-red-600">
              {detail.error.message}
            </Text>
          )}
          <DetailSection title={item.subject}>
            <DetailItem label="Status" value={item.status} />
            <DetailItem label="Penerima" value={item.recipient} />
            <DetailItem label="Pengirim" value={item.from_address} />
            <DetailItem label="Reply-to" value={item.reply_to} />
            <DetailItem label="Percobaan" value={item.attempts} />
            <DetailItem label="Catatan kegagalan" value={item.error} />
            <DetailItem label="Diterima penyedia" value={displayDateTime(item.accepted_at)} />
            <DetailItem label="Diperbarui" value={displayDateTime(item.updated_at)} />
          </DetailSection>
          <Text className="leading-6 text-slate-600">
            ACCEPTED hanya berarti penyedia menerima permintaan. EXECUTED pada persetujuan berarti
            pekerjaan pengiriman disimpan.
          </Text>
          {(item.uncertain || item.status === 'REVIEW_REQUIRED') && (
            <Text className="text-amber-700">
              Status penerimaan belum pasti. Tinjau log penyedia; pengiriman tidak boleh diulang
              otomatis.
            </Text>
          )}
          <ConfirmAction
            label="Ulangi pengiriman"
            description="Masukkan kembali pekerjaan email gagal ke antrean. Backend memeriksa stok, penawaran, persetujuan, batas percobaan, dan jendela pengiriman."
            disabled={
              detail.isError ||
              detail.isFetching ||
              item.uncertain ||
              item.status !== 'FAILED' ||
              item.attempts >= 5 ||
              !retryWindow
            }
            refresh={detail.refetch}
            execute={() => action.mutateAsync({ id, action: 'retry' })}
          />
          <ConfirmAction
            label="Batalkan antrean"
            description="Batalkan email yang masih antre. Email yang sedang dikirim atau telah diterima penyedia tidak dapat dibatalkan."
            disabled={
              detail.isError || detail.isFetching || item.uncertain || item.status !== 'QUEUED'
            }
            refresh={detail.refetch}
            execute={() => action.mutateAsync({ id, action: 'cancel' })}
          />
          <FeatureButton
            label="Buka penawaran"
            onPress={() => router.push('/offers/' + encodeURIComponent(item.offer_id))}
          />
          <FeatureButton
            label="Buka persetujuan"
            onPress={() => router.push('/approval/detail/' + encodeURIComponent(item.approval_id))}
          />
          <FeatureButton
            label="Perbarui status"
            disabled={detail.isFetching}
            onPress={() => {
              void detail.refetch();
            }}
          />
        </>
      )}
    </FeaturePage>
  );
}
