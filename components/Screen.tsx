import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import type { Href } from 'expo-router';
import { BackButton } from './BackButton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';

export function Screen({
  title,
  subtitle,
  children,
  action,
  backTo,
  avoidKeyboard = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  backTo?: Href;
  avoidKeyboard?: boolean;
}) {
  const { session, logout, loggingOut } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  return (
    <KeyboardAvoidingView
      className="flex-1"
      enabled={avoidKeyboard && Platform.OS === 'ios'}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <SafeAreaView
        className="flex-1 bg-slate-50"
        edges={backTo ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      >
        <View className="w-full max-w-[1100px] self-center px-4 pb-3 pt-4">
          {backTo && <BackButton fallback={backTo} />}
          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 200, minWidth: 0 }}>
              <Text className="text-xs font-semibold uppercase tracking-widest text-sky-700">
                SegarLaut
              </Text>
              <Text className="mt-1 text-2xl font-bold text-slate-900">{title}</Text>
              <Text className="mt-1 text-sm text-slate-500">
                {subtitle ??
                  `${session?.user.name} · ${session?.user.role === 'MANAGER' ? 'Manajer' : 'Staf'}`}
              </Text>
            </View>
            <View className="max-w-full flex-row flex-wrap items-center gap-2">
              {action}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Keluar dari akun"
                disabled={loggingOut}
                accessibilityState={{ disabled: loggingOut, busy: loggingOut }}
                hitSlop={12}
                className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-white p-3 disabled:opacity-40"
                onPress={() => {
                  setLogoutError(null);
                  void logout().catch(() =>
                    setLogoutError('Penyimpanan sesi gagal dibersihkan. Coba keluar lagi.'),
                  );
                }}
              >
                <Ionicons name="log-out-outline" size={22} color="#64748b" />
              </Pressable>
            </View>
          </View>
          {logoutError && (
            <Text accessibilityRole="alert" className="mt-3 text-red-600">
              {logoutError}
            </Text>
          )}
        </View>
        <View className="w-full min-w-0 max-w-[1100px] flex-1 self-center">{children}</View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
