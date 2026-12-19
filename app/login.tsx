import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';

export default function Login() {
  const { login, error: sessionError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (loading || !email.trim() || !password) return;
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow justify-center px-6 py-12"
        >
          <View className="mb-6 h-16 w-16 items-center justify-center rounded-2xl bg-sky-100">
            <Ionicons name="fish" color="#0284c7" size={36} />
          </View>
          <Text className="text-3xl font-bold text-sky-700">SegarLaut</Text>
          <Text className="mb-10 mt-2 text-base text-slate-500">
            Pengawas rantai dingin koperasi nelayan
          </Text>
          <Text className="mb-2 font-medium text-slate-700">Email</Text>
          <TextInput
            accessibilityLabel="Email"
            className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
            placeholder="nama@koperasi.id"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />
          <Text className="mb-2 font-medium text-slate-700">Kata sandi</Text>
          <TextInput
            accessibilityLabel="Kata sandi"
            className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
            placeholder="Kata sandi akun Anda"
            secureTextEntry
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
            editable={!loading}
            onSubmitEditing={submit}
            returnKeyType="go"
          />
          {(error || sessionError) && (
            <Text accessibilityRole="alert" className="mb-4 text-red-600">
              {error || sessionError}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={loading || !email.trim() || !password}
            onPress={submit}
            className="items-center rounded-xl bg-sky-600 py-4 disabled:opacity-50"
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="font-semibold text-white">Masuk</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
