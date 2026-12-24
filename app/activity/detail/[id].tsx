import { Pressable, ScrollView, Text } from 'react-native';
import { Redirect, router, useLocalSearchParams, usePathname } from 'expo-router';
import { useActivityModule } from '@/api/activity';
import { ACTOR_LABELS } from '@/api/activity/types';
import { DetailItem, DetailJson, DetailSection, displayDateTime } from '@/components/DetailSection';
import { QueryFeedback } from '@/components/QueryFeedback';
import { useAuth } from '@/lib/auth';

export default function ActivityDetailScreen() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const { useDetailActivity } = useActivityModule();
  const detail = useDetailActivity(id, usePathname().startsWith('/activity/detail/'));
  const item = detail.data;
  if (!manager) return <Redirect href="/" />;
  if (!item)
    return (
      <QueryFeedback
        loading={!!id && detail.isPending}
        error={id ? detail.error : new Error('ID aktivitas tidak valid.')}
        empty="Aktivitas tidak ditemukan."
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
        <DetailItem label="ID aktivitas" value={item.id} />
        <DetailItem label="Waktu" value={displayDateTime(item.created_at)} />
        <DetailItem label="Pelaku" value={ACTOR_LABELS[item.actor_type]} />
        <DetailItem label="ID pelaku" value={item.actor_id} />
        <DetailItem label="Alat" value={item.tool_name} />
        <DetailItem label="Alasan" value={item.reason || 'Tidak ada alasan tercatat.'} />
        <DetailItem label="ID batch" value={item.batch_id} />
        {item.batch_id && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/batch/detail/' + encodeURIComponent(item.batch_id!))}
          >
            <Text className="font-semibold text-sky-700">Buka detail batch →</Text>
          </Pressable>
        )}
        <DetailItem label="ID ruang" value={item.room_id} />
        {item.room_id && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/room/' + encodeURIComponent(item.room_id!))}
          >
            <Text className="font-semibold text-sky-700">Buka riwayat ruang →</Text>
          </Pressable>
        )}
      </DetailSection>
      <DetailJson title="Input tindakan" value={item.input} />
      <DetailJson title="Output tindakan" value={item.output} />
      <Pressable
        accessibilityRole="button"
        className="items-center py-4"
        onPress={() => {
          void detail.refetch();
        }}
      >
        <Text className="font-semibold text-sky-700">
          {detail.isFetching ? 'Memperbarui…' : 'Perbarui detail'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
