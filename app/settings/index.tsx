import { Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useAuth } from '@/lib/auth';
import { useProfile } from '@/hooks/useApi';
import { ConfirmAction } from '@/components/ConfirmAction';
import { SettingsGroup, SettingsPage, SettingsRow } from '@/components/settings/SettingsLayout';

export default function Settings() {
  const user = useAuth((state) => state.session?.user);
  const logout = useAuth((state) => state.logout);
  const profile = useProfile();
  const manager = user?.role === 'MANAGER';
  const initials =
    user?.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'SL';
  return (
    <SettingsPage title="Pengaturan">
      <View className="flex-row items-center gap-4 px-1">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-[#dfeee4]">
          <Text className="text-lg font-bold text-[#19624c]">{initials}</Text>
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-lg font-semibold text-[#183e32]">
            {user?.name ?? 'Akun SegarLaut'}
          </Text>
          <Text className="text-sm text-[#748079]">{manager ? 'Manajer' : 'Staf'} · SegarLaut</Text>
        </View>
      </View>
      <SettingsGroup label="Preferensi & keamanan">
        <SettingsRow
          icon="notifications-outline"
          label="Notifikasi"
          description={manager ? 'Izin perangkat dan tes push' : 'Pengingat catat suhu setiap jam'}
          onPress={() => router.push('/settings/notifications')}
        />
        <SettingsRow
          icon="lock-closed-outline"
          label="Ubah kata sandi"
          last
          onPress={() => router.push('/ubah-password')}
        />
      </SettingsGroup>
      <SettingsGroup label="Koperasi">
        <SettingsRow
          icon="thermometer-outline"
          label="Catat suhu manual"
          onPress={() => router.push('/temperature/new')}
        />
        <SettingsRow
          icon="trending-up-outline"
          label="Harga pasar"
          last={!manager}
          onPress={() => router.push('/market-prices')}
        />
        {manager && (
          <>
            <SettingsRow
              icon="bar-chart-outline"
              label="Laporan koperasi"
              onPress={() => router.push('/reports')}
            />
            <SettingsRow
              icon="options-outline"
              label="Kelola data koperasi"
              last
              onPress={() => router.push('/manage')}
            />
          </>
        )}
      </SettingsGroup>
      <SettingsGroup>
        <ConfirmAction
          label="Keluar dari perangkat ini"
          description="Akhiri sesi SegarLaut di perangkat ini."
          refresh={profile.refetch}
          execute={logout}
          renderTrigger={({ onPress, disabled }) => (
            <SettingsRow
              icon="log-out-outline"
              label="Keluar"
              last
              destructive
              disabled={disabled}
              onPress={onPress}
            />
          )}
        />
      </SettingsGroup>
      <Text className="pb-4 text-center text-xs text-[#8a988f]">
        SegarLaut · Versi {Constants.expoConfig?.version ?? '—'}
      </Text>
    </SettingsPage>
  );
}
