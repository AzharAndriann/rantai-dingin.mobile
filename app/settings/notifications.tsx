import { Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { SettingsGroup, SettingsPage, SettingsRow } from '@/components/settings/SettingsLayout';
import { PushTestControl } from '@/components/PushTestControl';
import { FeatureButton } from '@/components/FeatureControls';

export default function NotificationSettings() {
  const staff = useAuth((state) => state.session?.user.role === 'STAFF');
  const permission = useNotificationPermission();
  const labels = {
    loading: 'Memeriksa izin…',
    granted: 'Diizinkan',
    denied: 'Belum diizinkan',
    unavailable: 'Tidak tersedia',
    error: 'Belum dapat diperiksa',
  };
  return (
    <SettingsPage title="Notifikasi" backTo="/settings">
      <SettingsGroup label="Izin perangkat">
        <View className="flex-row items-center gap-4 p-5">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-[#e7f2e9]">
            <Ionicons
              name={
                permission.status === 'granted'
                  ? 'notifications-outline'
                  : 'notifications-off-outline'
              }
              size={22}
              color="#19624c"
            />
          </View>
          <View className="min-w-0 flex-1 gap-1">
            <Text className="font-semibold text-[#254638]">Push notifikasi</Text>
            <Text className="text-sm text-[#748079]">{labels[permission.status]}</Text>
          </View>
        </View>
        {Platform.OS === 'android' && permission.status !== 'unavailable' && (
          <SettingsRow
            icon="settings-outline"
            label="Atur izin di Android"
            description="Aktifkan atau nonaktifkan notifikasi melalui pengaturan perangkat."
            last
            onPress={() => {
              void permission.openSettings();
            }}
          />
        )}
      </SettingsGroup>
      {permission.message && (
        <Text
          accessibilityRole={permission.status === 'error' ? 'alert' : undefined}
          className="text-sm leading-6 text-[#748079]"
        >
          {permission.message}
        </Text>
      )}
      {permission.status === 'error' && (
        <View className="self-start">
          <FeatureButton
            label="Periksa lagi"
            onPress={() => {
              void permission.refresh();
            }}
          />
        </View>
      )}
      <View className="flex-row items-start gap-3 rounded-2xl border border-[#dce9df] bg-[#eaf3ec] p-5">
        <Ionicons name="time-outline" size={22} color="#19624c" />
        <View className="min-w-0 flex-1 gap-2">
          <Text className="font-semibold text-[#254638]">Pengingat pencatatan suhu</Text>
          <Text className="text-sm leading-6 text-[#55705e]">
            {staff
              ? 'Dikirim setiap pergantian jam WIB selama akun staf aktif dan koperasi memiliki ruang pendingin. Ketuk pengingat untuk membuka form pencatatan suhu.'
              : 'Pengingat setiap jam dikirim khusus staf. Manajer tetap dapat menerima peringatan suhu dan menguji push di perangkat ini.'}
          </Text>
        </View>
      </View>
      <PushTestControl />
    </SettingsPage>
  );
}
