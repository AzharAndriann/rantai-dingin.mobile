import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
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
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/lib/auth';
import { LoginBackground } from '@/components/LoginBackground';
import { LoginIntro } from '@/components/LoginIntro';
import { SegarLautLogo } from '@/components/SegarLautLogo';
import { ModalSheet } from '@/components/ModalSheet';
import { FeatureButton } from '@/components/FeatureControls';

// Layar pembuka cukup tampil sekali setiap aplikasi dibuka (tidak diulang setelah logout).
let introSudahTampil = false;

export default function Login() {
  const { login, error: sessionError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<'email' | 'password' | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [help, setHelp] = useState<'password' | 'register' | null>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [showIntro, setShowIntro] = useState(!introSudahTampil);
  const entrance = useRef(new Animated.Value(0)).current;

  const finishIntro = useCallback(() => {
    introSudahTampil = true;
    setShowIntro(false);
  }, []);

  useEffect(() => {
    if (showIntro) return;
    Animated.timing(entrance, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [showIntro, entrance]);

  const submit = async () => {
    if (loading) return;
    if (!email.trim() || !password) {
      setError('Isi email dan kata sandi terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal masuk. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#347D83', '#12383D']} style={{ flex: 1 }}>
      <StatusBar style="light" />
      <LoginBackground />
      <SafeAreaView className="flex-1">
        {showIntro ? (
          <LoginIntro onDone={finishIntro} />
        ) : (
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              contentContainerClassName="flex-grow justify-center px-4 py-6"
            >
              <Animated.View
                style={{
                  width: '100%',
                  maxWidth: 440,
                  alignSelf: 'center',
                  opacity: entrance,
                  transform: [
                    {
                      translateY: entrance.interpolate({
                        inputRange: [0, 1],
                        outputRange: [32, 0],
                      }),
                    },
                  ],
                }}
              >
                <View className="mb-6 items-center gap-3">
                  <SegarLautLogo size={72} />
                  <Text className="text-2xl font-bold leading-8 text-white">SegarLaut</Text>
                </View>

                <View className="w-full gap-6 rounded-3xl border border-[#DBE5DF] bg-white px-6 py-7">
                  <View className="w-full items-center gap-2">
                    <Text
                      accessibilityRole="header"
                      className="text-center text-2xl font-bold leading-8 tracking-[-0.4px] text-[#151D1A]"
                    >
                      Selamat datang
                    </Text>
                    <Text className="max-w-[300px] text-center text-base leading-6 text-[#57605C]">
                      Akses pemantauan rantai dingin dan pengelolaan data koperasi perikanan laut.
                    </Text>
                  </View>

                  {(error || sessionError) && (
                    <View
                      className="flex-row items-center gap-2 rounded-xl bg-[#FFDAD6] px-4 py-2.5"
                      accessibilityRole="alert"
                      accessibilityLiveRegion="polite"
                    >
                      <Ionicons name="alert-circle-outline" size={20} color="#410002" />
                      <Text className="flex-1 text-sm leading-5 text-[#410002]">
                        {error || sessionError}
                      </Text>
                    </View>
                  )}

                  <View className="gap-4">
                    <View className="gap-2">
                      <Text className="text-base font-semibold leading-6 text-[#151D1A]">
                        Email
                      </Text>
                      <View
                        className={`flex-row items-center rounded-xl border bg-[#F9FDFC] ${focused === 'email' ? 'border-[#1E5C4B]' : 'border-[#DBE5DF]'}`}
                      >
                        <View className="pl-4">
                          <Ionicons
                            name="mail-outline"
                            size={20}
                            color={focused === 'email' ? '#1E5C4B' : '#57605C'}
                          />
                        </View>
                        <TextInput
                          accessibilityLabel="Email"
                          className="min-h-14 min-w-0 flex-1 px-3 py-3 text-base text-[#151D1A]"
                          placeholder="nama@koperasi.id"
                          placeholderTextColor="#57605C"
                          selectionColor="#1E5C4B"
                          autoCapitalize="none"
                          autoCorrect={false}
                          keyboardType="email-address"
                          autoComplete="email"
                          value={email}
                          onChangeText={(value) => {
                            setEmail(value);
                            setError(null);
                          }}
                          onFocus={() => setFocused('email')}
                          onBlur={() => setFocused(null)}
                          editable={!loading}
                          returnKeyType="next"
                          onSubmitEditing={() => passwordInput.current?.focus()}
                          submitBehavior="submit"
                        />
                      </View>
                    </View>
                    <View className="gap-2">
                      <View className="flex-row flex-wrap items-center justify-between gap-2">
                        <Text className="text-base font-semibold leading-6 text-[#151D1A]">
                          Kata Sandi
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => setHelp('password')}
                          hitSlop={12}
                          className="justify-center"
                        >
                          <Text className="text-sm font-semibold leading-6 text-[#1E5C4B]">
                            Lupa kata sandi?
                          </Text>
                        </Pressable>
                      </View>
                      <View
                        className={`flex-row items-center rounded-xl border bg-[#F9FDFC] ${focused === 'password' ? 'border-[#1E5C4B]' : 'border-[#DBE5DF]'}`}
                      >
                        <View className="pl-4">
                          <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color={focused === 'password' ? '#1E5C4B' : '#57605C'}
                          />
                        </View>
                        <TextInput
                          ref={passwordInput}
                          accessibilityLabel="Kata sandi"
                          className="min-h-14 min-w-0 flex-1 py-3 pl-3 text-base text-[#151D1A]"
                          placeholder="Masukkan kata sandi"
                          placeholderTextColor="#57605C"
                          selectionColor="#1E5C4B"
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          autoCorrect={false}
                          autoComplete="current-password"
                          value={password}
                          onChangeText={(value) => {
                            setPassword(value);
                            setError(null);
                          }}
                          onFocus={() => setFocused('password')}
                          onBlur={() => setFocused(null)}
                          editable={!loading}
                          onSubmitEditing={submit}
                          returnKeyType="go"
                        />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                          onPress={() => setShowPassword((value) => !value)}
                          className="min-h-14 w-12 items-center justify-center"
                        >
                          <Ionicons
                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                            size={20}
                            color="#57605C"
                          />
                        </Pressable>
                      </View>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={loading ? 'Sedang masuk' : 'Masuk'}
                      accessibilityState={{ disabled: loading, busy: loading }}
                      disabled={loading}
                      onPress={submit}
                      className="mt-1 min-h-14 items-center justify-center rounded-xl bg-[#1E5C4B] px-6 py-3 active:bg-[#354B43] disabled:opacity-[0.65]"
                    >
                      {loading ? (
                        <ActivityIndicator color="white" />
                      ) : (
                        <Text className="text-base font-semibold leading-6 text-white">Masuk</Text>
                      )}
                    </Pressable>
                  </View>

                  <View className="flex-row flex-wrap items-center justify-center gap-1 border-t border-[#DBE5DF] pt-3">
                    <Text className="text-base leading-6 text-[#57605C]">Belum punya akun?</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setHelp('register')}
                      className="min-h-11 justify-center px-1"
                    >
                      <Text className="text-base font-semibold leading-6 text-[#1E5C4B]">
                        Daftar
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
      <ModalSheet visible={help !== null} onClose={() => setHelp(null)} maxWidth={440}>
        <Text accessibilityRole="header" className="text-xl font-bold text-slate-900">
          {help === 'password' ? 'Lupa kata sandi?' : 'Daftar akun'}
        </Text>
        <Text className="leading-6 text-slate-600">
          {help === 'password'
            ? 'Hubungi admin koperasi untuk bantuan pemulihan akun.'
            : 'Hubungi admin koperasi untuk mendaftarkan akun SegarLaut.'}
        </Text>
        <FeatureButton label="Mengerti" onPress={() => setHelp(null)} />
      </ModalSheet>
    </LinearGradient>
  );
}
