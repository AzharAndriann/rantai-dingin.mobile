import { useState } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { useOfferModule } from '@/api/offer';
import { useAuth } from '@/lib/auth';
import { FeaturePage } from '@/components/FeaturePage';
import { Field, FeatureButton } from '@/components/FeatureControls';
import { DetailItem, DetailSection, displayDateTime } from '@/components/DetailSection';
import { ConfirmAction } from '@/components/ConfirmAction';
import { QueryFeedback } from '@/components/QueryFeedback';
import { rupiah } from '@/lib/format';
export default function OfferDetail() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const params = useLocalSearchParams<{ id: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const { useDetail, useRequestSend } = useOfferModule();
  const detail = useDetail(id);
  const send = useRequestSend();
  const [reason, setReason] = useState('Kirim penawaran email kepada pembeli.');
  if (!manager) return <Redirect href="/" />;
  const item = detail.data;
  return (
    <FeaturePage backTo="/offers" title="Detail penawaran">
      {!item ? (
        <QueryFeedback
          loading={!!id && detail.isPending}
          error={detail.error}
          empty="Penawaran tidak ditemukan."
          retry={detail.refetch}
        />
      ) : (
        <>
          {detail.error && (
            <Text accessibilityRole="alert" className="text-red-600">
              {detail.error.message}
            </Text>
          )}
          <DetailSection title={item.buyer.name}>
            <DetailItem label="Status" value={item.status} />
            <DetailItem label="Harga per kg" value={rupiah(item.price_per_kg)} />
            <DetailItem label="Batch" value={item.batch.code} />
            <DetailItem label="Kontak" value={item.buyer.contact} />
            <DetailItem label="Channel" value={item.buyer.channel} />
            <DetailItem label="Dibuat" value={displayDateTime(item.created_at)} />
            <DetailItem label="Pesan" value={item.message} />
          </DetailSection>
          <FeatureButton
            label="Buka batch"
            onPress={() => router.push('/batch/detail/' + encodeURIComponent(item.batch_id))}
          />
          {item.email_delivery ? (
            <FeatureButton
              label={'Pantau email: ' + item.email_delivery.status}
              onPress={() => router.push('/email/' + encodeURIComponent(item.email_delivery!.id))}
            />
          ) : (
            item.status === 'DRAFT' && (
              <DetailSection title="Ajukan pengiriman">
                <Text className="leading-6 text-slate-600">
                  Usulan harus disetujui di halaman Persetujuan sebelum pekerjaan email dibuat.
                </Text>
                {item.buyer.channel !== 'email' && (
                  <Text className="text-amber-700">
                    Channel pembeli harus email untuk memakai pengiriman ini.
                  </Text>
                )}
                <Field
                  label="Alasan pengiriman"
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  maxLength={2000}
                />
                <ConfirmAction
                  label="Ajukan pengiriman email"
                  description="Buat usulan pengiriman untuk ditinjau pengelola. Email belum dikirim pada langkah ini."
                  disabled={
                    detail.isError ||
                    detail.isFetching ||
                    item.batch.status !== 'IN_STORAGE' ||
                    item.buyer.channel !== 'email' ||
                    reason.trim().length < 5
                  }
                  refresh={detail.refetch}
                  execute={async () => {
                    const approval = await send.mutateAsync({ id, reason: reason.trim() });
                    router.push('/approval/detail/' + encodeURIComponent(approval.id));
                  }}
                />
              </DetailSection>
            )
          )}
          <FeatureButton
            label="Perbarui"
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
