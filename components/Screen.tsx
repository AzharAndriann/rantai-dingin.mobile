import type { ReactNode } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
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
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  backTo?: Href;
}) {
  const { session, logout } = useAuth();
  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top', 'left', 'right']}>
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
              hitSlop={12}
              className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-white p-3"
              onPress={() => {
                void logout().catch(() =>
                  Alert.alert('Gagal keluar', 'Penyimpanan sesi gagal dibersihkan. Coba lagi.'),
                );
              }}
            >
              <Ionicons name="log-out-outline" size={22} color="#64748b" />
            </Pressable>
          </View>
        </View>
      </View>
      <View className="w-full min-w-0 max-w-[1100px] flex-1 self-center">{children}</View>
    </SafeAreaView>
  );
}
