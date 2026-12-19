import type { ReactNode } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';

export function Screen({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const { session, logout } = useAuth();
  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 pb-3 pt-4">
        <View className="flex-1 pr-3">
          <Text className="text-xs font-semibold uppercase tracking-widest text-sky-700">
            SegarLaut
          </Text>
          <Text className="mt-1 text-2xl font-bold text-slate-900">{title}</Text>
          <Text className="mt-1 text-sm text-slate-500">
            {subtitle ??
              `${session?.user.name} · ${session?.user.role === 'MANAGER' ? 'Manajer' : 'Staf'}`}
          </Text>
        </View>
        {action}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Keluar dari akun"
          hitSlop={12}
          className="ml-3 rounded-xl bg-white p-3"
          onPress={() => {
            void logout().catch(() =>
              Alert.alert('Gagal keluar', 'Penyimpanan sesi gagal dibersihkan. Coba lagi.'),
            );
          }}
        >
          <Ionicons name="log-out-outline" size={22} color="#64748b" />
        </Pressable>
      </View>
      {children}
    </SafeAreaView>
  );
}
