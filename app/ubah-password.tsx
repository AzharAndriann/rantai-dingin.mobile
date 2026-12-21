import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
} from 'react-native';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  editable: boolean;
  autoComplete: 'current-password' | 'new-password';
};

function Field({ label, value, onChangeText, editable, autoComplete }: FieldProps) {
  return (
    <>
      <Text className="mb-2 font-medium text-slate-700">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={autoComplete}
        value={value}
        onChangeText={onChangeText}
        editable={editable}
      />
    </>
  );
}

export default function UbahPassword() {
  const logout = useAuth((state) => state.logout);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (loading) return;
    if (!current || !next || !confirm) {
      setError('Semua kolom wajib diisi.');
      return;
    }
    if (next !== confirm) {
      setError('Konfirmasi password tidak sama dengan password baru.');
      return;
    }
    if (next === current) {
      setError('Password baru harus berbeda dari password saat ini.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api<unknown>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      Alert.alert(
        'Berhasil',
        'Password sudah diubah. Silakan masuk kembali dengan password baru.',
        [{ text: 'Masuk kembali', onPress: () => void logout() }],
        { cancelable: false },
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="p-6">
        <Field
          label="Password saat ini"
          value={current}
          onChangeText={setCurrent}
          editable={!loading}
          autoComplete="current-password"
        />
        <Field
          label="Password baru"
          value={next}
          onChangeText={setNext}
          editable={!loading}
          autoComplete="new-password"
        />
        <Field
          label="Konfirmasi password baru"
          value={confirm}
          onChangeText={setConfirm}
          editable={!loading}
          autoComplete="new-password"
        />
        {error ? (
          <Text accessibilityRole="alert" className="mb-4 text-red-600">
            {error}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={submit}
          className="items-center rounded-xl bg-sky-600 py-4 disabled:opacity-50"
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="font-semibold text-white">Ubah password</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}