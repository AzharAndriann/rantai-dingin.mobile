import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Approval } from '@/api/approval/types';
import { ApprovalStatusBadge } from './ApprovalStatusBadge';
import { relativeTime, rupiah } from '@/lib/format';

export function ApprovalCard({ item }: { item: Approval }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'Lihat usulan ' + item.action}
      onPress={() => router.push('/approval/detail/' + encodeURIComponent(item.id))}
      className="mb-3 gap-3 rounded-2xl border border-slate-200 bg-white p-4"
    >
      <View className="flex-row flex-wrap items-start justify-between gap-2">
        <ApprovalStatusBadge status={item.status} />
        <Text className="text-xs text-slate-400">{relativeTime(item.created_at)}</Text>
      </View>
      <Text className="text-base font-semibold text-slate-900">{item.action}</Text>
      <Text numberOfLines={3} className="leading-6 text-slate-600">
        {item.reason}
      </Text>
      <Text className="font-semibold text-sky-700">Dampak: {rupiah(item.impact_rp)}</Text>
      {item.escalated_at && (
        <Text className="text-sm font-semibold text-amber-700">
          Perlu perhatian: usulan telah dieskalasi.
        </Text>
      )}
      <Text className="text-sm font-semibold text-sky-700">Lihat detail usulan →</Text>
    </Pressable>
  );
}
