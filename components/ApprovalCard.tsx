import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useDecideApproval } from '@/hooks/useApi';
import { useAuth } from '@/lib/auth';
import { relativeTime, rupiah } from '@/lib/format';
import type { Approval } from '@/lib/types';

export function ApprovalCard({ item }: { item: Approval }) {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const decide = useDecideApproval();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <View className="mb-3 rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="text-xs text-slate-400">{relativeTime(item.created_at)}</Text>
      <Text className="mt-2 text-base font-semibold text-slate-900">{item.action}</Text>
      <Text className="mt-2 leading-6 text-slate-600">{item.reason}</Text>
      <Text className="mt-3 font-semibold text-sky-700">Dampak: {rupiah(item.impact_rp)}</Text>
      {item.alternatives?.length ? (
        <Text className="mt-2 text-sm text-slate-500">
          Alternatif: {item.alternatives.join('; ')}
        </Text>
      ) : null}
      {decide.error && (
        <Text accessibilityRole="alert" className="mt-3 text-red-600">
          {decide.error.message}
        </Text>
      )}
      {decide.isPending && <ActivityIndicator className="mt-3" color="#0284c7" />}
      {!manager ? (
        <Text className="mt-4 text-sm text-slate-500">Menunggu keputusan manajer.</Text>
      ) : rejecting ? (
        <View className="mt-4">
          <TextInput
            accessibilityLabel="Alasan penolakan"
            className="rounded-xl border border-slate-200 px-3 py-3 text-slate-900"
            placeholder="Alasan penolakan (min. 3 karakter)"
            multiline
            maxLength={2000}
            value={reason}
            onChangeText={setReason}
            editable={!decide.isPending}
          />
          <View className="mt-3 flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              className="flex-1 items-center rounded-xl bg-red-600 px-2 py-3 disabled:opacity-50"
              disabled={reason.trim().length < 3 || decide.isPending}
              onPress={() =>
                decide.mutate({ id: item.id, decision: 'reject', reason: reason.trim() })
              }
            >
              <Text className="font-semibold text-white">Kirim penolakan</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={decide.isPending}
              className="items-center rounded-xl bg-slate-100 px-4 py-3 disabled:opacity-50"
              onPress={() => {
                setRejecting(false);
                decide.reset();
              }}
            >
              <Text className="text-slate-700">Batal</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View className="mt-4 flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={decide.isPending}
            className="flex-1 items-center rounded-xl bg-green-600 py-3 disabled:opacity-50"
            onPress={() => decide.mutate({ id: item.id, decision: 'approve' })}
          >
            <Text className="font-semibold text-white">Setujui</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={decide.isPending}
            className="flex-1 items-center rounded-xl bg-slate-100 py-3 disabled:opacity-50"
            onPress={() => {
              setRejecting(true);
              decide.reset();
            }}
          >
            <Text className="font-semibold text-slate-700">Tolak</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
