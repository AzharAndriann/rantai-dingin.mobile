import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { useApprovalModule } from '@/api/approval';
import { ApprovalStatusBadge } from '@/components/ApprovalStatusBadge';
import { ApprovalDecision } from '@/components/ApprovalDecision';
import { DetailItem, DetailJson, DetailSection, displayDateTime } from '@/components/DetailSection';
import { QueryFeedback } from '@/components/QueryFeedback';
import { rupiah } from '@/lib/format';

export default function ApprovalDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const { useDetailApproval } = useApprovalModule();
  const detail = useDetailApproval(id, usePathname().startsWith('/approval/detail/'));
  const item = detail.data;
  if (!item)
    return (
      <QueryFeedback
        loading={!!id && detail.isPending}
        error={id ? detail.error : new Error('ID usulan tidak valid.')}
        empty="Usulan tidak ditemukan."
        retry={detail.refetch}
      />
    );
  return (
    <ScrollView
      className="flex-1 bg-slate-50"
      contentContainerClassName="p-4 pb-10"
      contentContainerStyle={{ width: '100%', maxWidth: 900, alignSelf: 'center' }}
    >
      {detail.error && (
        <Text accessibilityRole="alert" className="mb-3 text-red-600">
          Pembaruan gagal: {detail.error.message}
        </Text>
      )}
      <DetailSection title={item.action}>
        <ApprovalStatusBadge status={item.status} />
        <DetailItem label="Alasan" value={item.reason} />
        <DetailItem label="Dampak rupiah" value={rupiah(item.impact_rp)} />
        <DetailItem
          label="Alternatif"
          value={item.alternatives?.join('\n') || 'Tidak ada alternatif tercatat.'}
        />
        <DetailItem label="Dibuat" value={displayDateTime(item.created_at)} />
        <DetailItem
          label="Pengambil keputusan"
          value={item.decided_by?.name ?? 'Belum diputuskan'}
        />
        <DetailItem label="Waktu keputusan" value={displayDateTime(item.decided_at)} />
        <DetailItem label="Waktu eksekusi" value={displayDateTime(item.executed_at)} />
        {item.rejection_reason && (
          <DetailItem label="Alasan penolakan" value={item.rejection_reason} />
        )}
      </DetailSection>
      {item.batch && (
        <DetailSection title="Konteks batch">
          <DetailItem label="Batch" value={item.batch.code} />
          <DetailItem
            label="Ikan dan berat"
            value={item.batch.species.name + ' · ' + item.batch.weight_kg + ' kg'}
          />
          <DetailItem label="Penyimpanan" value={item.batch.room.name} />
          <DetailItem label="Status batch" value={item.batch.status} />
          <DetailItem
            label="Sisa umur simpan"
            value={
              item.batch.remaining_hours === null
                ? 'Belum dihitung'
                : item.batch.remaining_hours + ' jam'
            }
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/batch/detail/' + encodeURIComponent(item.batch!.id))}
          >
            <Text className="font-semibold text-sky-700">Buka detail batch →</Text>
          </Pressable>
        </DetailSection>
      )}
      {item.offer && (
        <DetailSection title="Konteks penawaran">
          <DetailItem label="Pembeli" value={item.offer.buyer.name} />
          <DetailItem label="Kontak" value={item.offer.buyer.contact} />
          <DetailItem label="Channel" value={item.offer.buyer.channel} />
          <DetailItem label="Harga per kg" value={rupiah(item.offer.price_per_kg)} />
          <DetailItem label="Status penawaran" value={item.offer.status} />
          <DetailItem label="Pesan penawaran" value={item.offer.message} />
          {item.offer.email_delivery && (
            <>
              <DetailItem
                label="Status pengiriman email"
                value={item.offer.email_delivery.status}
              />
              {item.offer.email_delivery.error && (
                <DetailItem label="Catatan pengiriman" value={item.offer.email_delivery.error} />
              )}
            </>
          )}
        </DetailSection>
      )}
      <ApprovalDecision
        item={item}
        disabled={detail.isError || detail.isFetching}
        refresh={detail.refetch}
      />
      <DetailJson title="Parameter usulan" value={item.proposed_params} />
      {item.final_params && (
        <DetailJson title="Parameter yang disetujui" value={item.final_params} />
      )}
      <DetailJson
        title={item.status === 'FAILED' ? 'Informasi kegagalan' : 'Hasil eksekusi'}
        value={item.result}
      />
      {(item.escalated_at ||
        item.recovered_at ||
        item.recovery_reason ||
        item.status === 'APPROVED') && (
        <DetailSection title="Eskalasi dan pemulihan">
          <DetailItem label="Dieskalasi" value={displayDateTime(item.escalated_at)} />
          <DetailItem label="Dipulihkan" value={displayDateTime(item.recovered_at)} />
          <DetailItem label="Catatan pemulihan" value={item.recovery_reason} />
          {item.status === 'APPROVED' && (
            <Text className="text-sky-700">
              Usulan disetujui; eksekusi masih diproses. Status akan diperbarui otomatis.
            </Text>
          )}
        </DetailSection>
      )}
      <View className="items-center py-3">
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void detail.refetch();
          }}
        >
          <Text className="font-semibold text-sky-700">Perbarui detail</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
