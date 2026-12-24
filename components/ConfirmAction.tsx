import { useRef, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { ApiRequestError } from '@/api/request';
import { FeatureButton } from './FeatureControls';
export function ConfirmAction({
  label,
  description,
  execute,
  disabled,
  refresh,
}: {
  label: string;
  description: string;
  execute: () => Promise<unknown>;
  disabled?: boolean;
  refresh: () => Promise<{ isError: boolean }>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const confirm = async () => {
    if (lock.current || disabled || uncertain) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await execute();
      setOpen(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Tindakan gagal.');
      setUncertain(failure instanceof ApiRequestError && failure.uncertain);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <>
      <FeatureButton label={label} disabled={disabled || busy} onPress={() => setOpen(true)} />
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!busy) setOpen(false);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/40 p-4">
          <ScrollView
            style={{ width: '100%', maxWidth: 520 }}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          >
            <View accessibilityViewIsModal className="gap-4 rounded-2xl bg-white p-5">
              <Text className="text-xl font-bold text-slate-900">{label}?</Text>
              <Text className="leading-6 text-slate-600">{description}</Text>
              {error && (
                <Text accessibilityRole="alert" className="text-red-600">
                  {error}
                </Text>
              )}
              {uncertain && (
                <Text className="text-amber-700">
                  Hasil belum pasti. Periksa data terbaru sebelum mengulangi tindakan.
                </Text>
              )}
              {uncertain && (
                <FeatureButton
                  label="Periksa status"
                  disabled={busy}
                  onPress={() => {
                    setBusy(true);
                    void refresh()
                      .then((result) => {
                        if (!result.isError) setUncertain(false);
                      })
                      .catch(() => setError('Pembaruan gagal. Coba periksa lagi.'))
                      .finally(() => setBusy(false));
                  }}
                />
              )}
              <View className="flex-row flex-wrap gap-3">
                <FeatureButton label="Tutup" disabled={busy} onPress={() => setOpen(false)} />
                <FeatureButton
                  label={busy ? 'Memproses…' : 'Konfirmasi'}
                  disabled={busy || uncertain || disabled}
                  onPress={() => {
                    void confirm();
                  }}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
