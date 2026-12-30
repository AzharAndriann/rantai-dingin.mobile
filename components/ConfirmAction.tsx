import { useRef, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { ApiRequestError } from '@/api/request';
import { FeatureButton } from './FeatureControls';
import { ModalSheet } from './ModalSheet';
export function ConfirmAction({
  label,
  description,
  execute,
  disabled,
  refresh,
  renderTrigger,
}: {
  label: string;
  description: string;
  execute: () => Promise<unknown>;
  disabled?: boolean;
  refresh: () => Promise<{ isError: boolean }>;
  renderTrigger?: (props: { onPress: () => void; disabled: boolean }) => ReactNode;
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
      {renderTrigger ? (
        renderTrigger({ onPress: () => setOpen(true), disabled: !!disabled || busy })
      ) : (
        <FeatureButton label={label} disabled={disabled || busy} onPress={() => setOpen(true)} />
      )}
      <ModalSheet
        visible={open}
        maxWidth={520}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
      >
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
      </ModalSheet>
    </>
  );
}
