import { useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { usePathname } from 'expo-router';
import { usePushTestModule } from '@/api/push-test';
import type { PushTestStatus, SchedulePushTest } from '@/api/push-test/types';
import { ApiRequestError } from '@/api/request';
import { preparePushTest, pushTestUnavailableReason } from '@/lib/push-test';
import { useAuth } from '@/lib/auth';
import { logPushFailure } from '@/lib/push-diagnostics';
import { FeatureButton } from './FeatureControls';
import { DetailSection, displayDateTime } from './DetailSection';

const messages: Record<PushTestStatus, string> = {
  recorded: 'Permintaan tes tersimpan.',
  scheduled: 'Tes push dijadwalkan. Anda boleh meminimalkan aplikasi.',
  sending: 'Backend sedang mengirim tes ke FCM.',
  sent: 'FCM menerima pengiriman. Periksa notifikasi pada HP Anda.',
  partial: 'Sebagian pengiriman diterima FCM. Periksa notifikasi pada HP.',
  not_configured: 'Konfigurasi FCM server belum siap.',
  no_devices: 'Perangkat tidak lagi terdaftar untuk akun ini. Coba login kembali.',
  failed: 'Pengiriman FCM gagal. Periksa konfigurasi Firebase dan koneksi.',
  unknown: 'Hasil pengiriman belum pasti. Periksa notifikasi HP; tes tidak diulang otomatis.',
  cancelled: 'Tes dibatalkan karena akun/perangkat tidak tersedia atau jadwal sudah kedaluwarsa.',
};
export function PushTestControl() {
  const { useSchedule, useStatus } = usePushTestModule();
  const schedule = useSchedule();
  const [jobId, setJobId] = useState<string | null>(null);
  const status = useStatus(jobId, usePathname() === '/settings/notifications');
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const mounted = useRef(false);
  const lock = useRef(false);
  const pending = useRef<SchedulePushTest | null>(null);
  const job = status.data ?? schedule.data;
  const active = !!job && ['scheduled', 'sending'].includes(job.status);
  const unsupported = pushTestUnavailableReason();
  const [uncertain, setUncertain] = useState(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (deadline === null || !active) return;
    const timer = setInterval(
      () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))),
      1000,
    );
    return () => clearInterval(timer);
  }, [deadline, active]);
  const start = async () => {
    if (lock.current || active || unsupported) return;
    lock.current = true;
    setPreparing(true);
    setError(null);
    const token = useAuth.getState().session?.token;
    try {
      if (!pending.current) {
        schedule.reset();
        setJobId(null);
        setDeadline(null);
        setRemaining(null);
        const deviceId = await preparePushTest(() => mounted.current);
        pending.current = {
          device_id: deviceId,
          idempotency_key:
            'push-test-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
        };
      }
      if (!mounted.current || !token || useAuth.getState().session?.token !== token)
        throw new Error('Sesi berubah. Buka ulang pengaturan.');
      const result = await schedule.mutateAsync(pending.current);
      pending.current = null;
      if (!mounted.current) return;
      setUncertain(false);
      setJobId(result.id);
      const seconds = Math.max(
        0,
        Math.ceil((Date.parse(result.scheduled_for) - Date.parse(result.server_time)) / 1000),
      );
      setDeadline(Date.now() + seconds * 1000);
      setRemaining(seconds);
      Alert.alert(
        'Tes push notifikasi',
        result.status === 'scheduled' && seconds > 0
          ? 'Tes push dijadwalkan sekitar ' +
              seconds +
              ' detik lagi. Anda boleh meminimalkan aplikasi untuk menguji notifikasi background.'
          : messages[result.status],
      );
    } catch (failure) {
      logPushFailure('Tes push gagal', failure);
      const preserveRequest =
        failure instanceof ApiRequestError && (failure.uncertain || failure.status === 429);
      if (!preserveRequest) pending.current = null;
      if (mounted.current) {
        setUncertain(preserveRequest && pending.current !== null);
        setError(failure instanceof Error ? failure.message : 'Tes belum dapat dijadwalkan.');
      }
    } finally {
      lock.current = false;
      if (mounted.current) setPreparing(false);
    }
  };
  return (
    <DetailSection title="Pengaturan notifikasi">
      <Text className="text-sm leading-6 text-slate-600">
        Kirim tes push FCM ke HP ini sekitar 30 detik setelah penjadwalan berhasil.
      </Text>
      {unsupported && <Text className="text-sm text-amber-700">{unsupported}</Text>}
      <FeatureButton
        label={
          preparing || schedule.isPending
            ? 'Menyiapkan tes…'
            : active
              ? 'Tes sedang berjalan…'
              : uncertain
                ? 'Periksa penjadwalan yang sama'
                : 'Tes push notifikasi'
        }
        disabled={!!unsupported || preparing || schedule.isPending || active}
        onPress={() => {
          void start();
        }}
      />
      {error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {error}
        </Text>
      )}
      {uncertain && (
        <Text className="text-amber-700">
          Hasil penjadwalan belum pasti. Tombol periksa menggunakan permintaan yang sama agar tidak
          membuat tes ganda.
        </Text>
      )}
      {job && (
        <View className="gap-2">
          <Text accessibilityLiveRegion="polite" className="font-semibold text-[#19624c]">
            {job.status === 'scheduled' && remaining !== null && remaining > 0
              ? 'Push dijadwalkan dalam ' + remaining + ' detik.'
              : messages[job.status]}
          </Text>
          <Text className="text-xs text-slate-500">
            Jadwal server: {displayDateTime(job.scheduled_for)}
          </Text>
          {status.error && (
            <Text className="text-red-600">Pemeriksaan status gagal: {status.error.message}</Text>
          )}
          {status.error && (
            <FeatureButton
              label="Periksa status pengiriman"
              disabled={status.isFetching}
              onPress={() => {
                void status.refetch();
              }}
            />
          )}
        </View>
      )}
    </DetailSection>
  );
}
