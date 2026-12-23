import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useApprovalModule } from '@/api/approval';
import type { ApprovalDetail } from '@/api/approval/types';
import { ApiRequestError } from '@/api/request';
import { useAuth } from '@/lib/auth';
import { rupiah } from '@/lib/format';
import { DetailSection } from './DetailSection';

export function ApprovalDecision({
  item,
  disabled,
  refresh,
}: {
  item: ApprovalDetail;
  disabled: boolean;
  refresh: () => Promise<{ isError: boolean }>;
}) {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const { useDecideApproval } = useApprovalModule();
  const decide = useDecideApproval(item.id);
  const [operation, setOperation] = useState<'approve' | 'reject' | null>(null);
  const [reason, setReason] = useState('');
  const [needsCheck, setNeedsCheck] = useState(false);
  const [checking, setChecking] = useState(false);
  const lock = useRef(false);
  const email = item.tool_name === 'kirim_penawaran';
  const allowed =
    manager &&
    item.status === 'PENDING' &&
    !disabled &&
    !decide.isPending &&
    !checking &&
    !needsCheck;
  const error = decide.error;
  const checkStatus = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const result = await refresh();
      if (!result.isError) setNeedsCheck(false);
    } finally {
      setChecking(false);
    }
  };
  const confirm = () => {
    if (
      !allowed ||
      lock.current ||
      !operation ||
      (operation === 'reject' && reason.trim().length < 3)
    )
      return;
    lock.current = true;
    decide.mutate(
      { decision: operation, ...(operation === 'reject' ? { reason: reason.trim() } : {}) },
      {
        onSuccess: () => {
          setOperation(null);
          setReason('');
          setNeedsCheck(false);
        },
        onError: (failure) =>
          setNeedsCheck(failure instanceof ApiRequestError && failure.uncertain),
        onSettled: () => {
          lock.current = false;
        },
      },
    );
  };
  return (
    <DetailSection title="Keputusan pengelola">
      {email && (
        <Text className="leading-6 text-slate-600">
          Persetujuan EXECUTED berarti pekerjaan pengiriman email sudah disimpan. Status ini bukan
          bukti email sudah diterima pembeli. ACCEPTED pada pengiriman hanya berarti penyedia
          menerima permintaan.
        </Text>
      )}
      {item.status === 'APPROVED' && (
        <Text className="text-sky-700">
          Keputusan sudah disetujui. Menunggu hasil eksekusi backend; jangan mengirim keputusan
          ulang.
        </Text>
      )}
      {item.status === 'EXECUTED' && (
        <Text className="font-semibold text-green-700">
          {email
            ? 'Pekerjaan pengiriman telah dibuat. Lihat status pengiriman pada konteks penawaran.'
            : 'Usulan telah dieksekusi. Lihat hasil eksekusi dan data batch terbaru.'}
        </Text>
      )}
      {item.status === 'REJECTED' && (
        <Text className="text-slate-700">Usulan ditolak. {item.rejection_reason}</Text>
      )}
      {item.status === 'FAILED' && (
        <Text className="text-red-600">
          Eksekusi gagal atau dipulihkan setelah terputus. Tinjau hasil dan catatan pemulihan
          sebelum membuat usulan baru.
        </Text>
      )}
      {decide.isSuccess && (
        <Text accessibilityLiveRegion="polite" className="font-semibold text-green-700">
          Keputusan berhasil dicatat oleh server.
        </Text>
      )}
      {error && (
        <View className="gap-2">
          <Text accessibilityRole="alert" className="text-red-600">
            {error.message}
          </Text>
          {error instanceof ApiRequestError && error.status === 409 && (
            <Text className="text-amber-700">
              Status usulan berubah atau eksekusi tidak dapat diselesaikan. Detail sudah diminta
              ulang; gunakan status terbaru sebelum bertindak.
            </Text>
          )}
          {needsCheck && (
            <Text className="text-amber-700">
              Hasil keputusan belum pasti. Periksa status terlebih dahulu; keputusan tidak dikirim
              ulang otomatis.
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={checking || decide.isPending}
            onPress={() => {
              void checkStatus();
            }}
          >
            <Text className="py-2 font-semibold text-sky-700">
              {checking ? 'Memeriksa status…' : 'Periksa status keputusan'}
            </Text>
          </Pressable>
        </View>
      )}
      {item.status === 'PENDING' &&
        (!manager ? (
          <Text className="text-slate-500">Menunggu keputusan MANAGER.</Text>
        ) : (
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              disabled={!allowed}
              className="flex-1 items-center rounded-xl bg-green-600 py-3 disabled:opacity-50"
              onPress={() => {
                decide.reset();
                setOperation('approve');
              }}
            >
              <Text className="font-semibold text-white">Setujui</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!allowed}
              className="flex-1 items-center rounded-xl bg-slate-200 py-3 disabled:opacity-50"
              onPress={() => {
                decide.reset();
                setReason('');
                setOperation('reject');
              }}
            >
              <Text className="font-semibold text-slate-800">Tolak</Text>
            </Pressable>
          </View>
        ))}
      <Modal
        visible={operation !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!decide.isPending) setOperation(null);
        }}
      >
        <View className="flex-1 justify-center bg-black/40 px-5">
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 32 }}
          >
            <View accessibilityViewIsModal className="gap-4 rounded-2xl bg-white p-5">
              <Text className="text-xl font-bold text-slate-900">
                {operation === 'approve' ? 'Setujui dan jalankan usulan?' : 'Tolak usulan ini?'}
              </Text>
              <Text className="font-semibold text-slate-900">{item.action}</Text>
              <Text className="leading-6 text-slate-600">{item.reason}</Text>
              <Text className="font-semibold text-sky-700">Dampak: {rupiah(item.impact_rp)}</Text>
              {item.batch && <Text className="text-slate-700">Batch: {item.batch.code}</Text>}
              {item.offer && (
                <Text className="text-slate-700">
                  Pembeli: {item.offer.buyer.name} · {rupiah(item.offer.price_per_kg)}/kg
                </Text>
              )}
              {email && (
                <Text className="text-amber-700">
                  Tindakan ini membuat pekerjaan pengiriman email setelah disetujui.
                </Text>
              )}
              {operation === 'reject' && (
                <TextInput
                  accessibilityLabel="Alasan penolakan"
                  placeholder="Alasan penolakan (3–2000 karakter)"
                  value={reason}
                  onChangeText={setReason}
                  maxLength={2000}
                  multiline
                  editable={!decide.isPending}
                  className="min-h-24 rounded-xl border border-slate-300 p-3 text-slate-900"
                />
              )}
              {item.status !== 'PENDING' && (
                <Text className="text-amber-700">
                  Usulan ini sudah tidak menunggu keputusan. Tutup konfirmasi dan periksa detail
                  terbaru.
                </Text>
              )}
              {error && (
                <Text accessibilityRole="alert" className="text-red-600">
                  {error.message}
                </Text>
              )}
              {needsCheck && (
                <Pressable
                  accessibilityRole="button"
                  disabled={checking}
                  onPress={() => {
                    void checkStatus();
                  }}
                >
                  <Text className="font-semibold text-sky-700">
                    Periksa status sebelum melanjutkan
                  </Text>
                </Pressable>
              )}
              <View className="flex-row justify-end gap-3">
                <Pressable
                  accessibilityRole="button"
                  disabled={decide.isPending}
                  className="rounded-xl bg-slate-100 px-4 py-3"
                  onPress={() => setOperation(null)}
                >
                  <Text className="font-semibold text-slate-700">Batal</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={!allowed || (operation === 'reject' && reason.trim().length < 3)}
                  onPress={confirm}
                  className={
                    'rounded-xl px-4 py-3 disabled:opacity-50 ' +
                    (operation === 'approve' ? 'bg-green-600' : 'bg-red-600')
                  }
                >
                  {decide.isPending ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text className="font-semibold text-white">
                      {operation === 'approve' ? 'Setujui dan jalankan' : 'Konfirmasi penolakan'}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </DetailSection>
  );
}
