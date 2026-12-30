import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { FeaturePage } from '@/components/FeaturePage';
import { SettingsGroup, SettingsRow } from '@/components/settings/SettingsLayout';
import { QueryFeedback } from '@/components/QueryFeedback';
import { useProfile } from '@/hooks/useApi';
const ROLES = { MANAGER: 'Manajer', STAFF: 'Staf' };
export default function Profile() {
  const query = useProfile();
  const profile = query.data;
  return (
    <FeaturePage title="Profil" subtitle="Informasi akun dan akses koperasi" showBack={false}>
      {profile ? (
        <>
          <View className="gap-3 rounded-2xl bg-white p-5">
            <Text className="text-xl font-bold text-slate-900">{profile.name}</Text>
            <Text className="text-slate-600">{profile.email}</Text>
            <Text className="font-semibold text-[#19624c]">
              {ROLES[profile.role]} · {profile.cooperative.name}
            </Text>
          </View>
          {query.error && <Text className="text-red-600">{query.error.message}</Text>}
        </>
      ) : (
        <QueryFeedback
          loading={query.isPending}
          error={query.error}
          empty="Profil tidak ditemukan."
          retry={query.refetch}
        />
      )}
      <SettingsGroup>
        <SettingsRow
          icon="settings-outline"
          label="Pengaturan"
          description="Notifikasi, keamanan, dan preferensi akun"
          last
          onPress={() => router.push('/settings')}
        />
      </SettingsGroup>
    </FeaturePage>
  );
}
