import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { useAuth, expireSession } from '@/lib/auth';
import { axiosClient } from '@/lib/axiosClient';
import { apiRequest, ApiRequestError } from '@/api/request';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton, Field } from '@/components/FeatureControls';
export default function ChangePassword() {
  const token = useAuth((state) => state.session?.token);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const submit = async () => {
    if (lock.current || uncertain) return;
    if (
      !current ||
      next.length < 12 ||
      next.length > 200 ||
      confirmation !== next ||
      current === next
    ) {
      setError(
        'Isi password saat ini, password baru yang berbeda (12–200 karakter), dan konfirmasi yang sama.',
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(() =>
        axiosClient.post('/api/auth/change-password', {
          current_password: current,
          new_password: next,
        }),
      );
      if (token) {
        expireSession(token);
        useAuth.setState({
          error: 'Password berhasil diubah. Silakan masuk kembali dengan password baru.',
        });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Password gagal diubah.');
      setUncertain(failure instanceof ApiRequestError && failure.uncertain);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <FeaturePage
      title="Ubah password"
      backTo="/settings"
      subtitle="Setelah berhasil, sesi akun akan berakhir dan Anda harus masuk kembali."
    >
      <Field
        label="Password saat ini"
        value={current}
        onChangeText={setCurrent}
        maxLength={200}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        editable={!busy}
      />
      <Field
        label="Password baru"
        value={next}
        onChangeText={setNext}
        maxLength={200}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        editable={!busy}
      />
      <Field
        label="Konfirmasi password baru"
        value={confirmation}
        onChangeText={setConfirmation}
        maxLength={200}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        editable={!busy}
      />
      {error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {error}
        </Text>
      )}
      {uncertain && (
        <>
          <Text className="text-amber-700">
            Hasil perubahan belum pasti. Masuk kembali untuk memeriksa akses akun sebelum mengulang
            perubahan.
          </Text>
          <FeatureButton
            label="Kembali ke login"
            onPress={() => {
              if (token) expireSession(token);
            }}
          />
        </>
      )}
      <FeatureButton
        label={busy ? 'Menyimpan…' : 'Ubah password'}
        disabled={busy || uncertain}
        onPress={() => {
          void submit();
        }}
      />
    </FeaturePage>
  );
}
