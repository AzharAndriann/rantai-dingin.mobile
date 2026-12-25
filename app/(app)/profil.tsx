import { PushTestControl } from '@/components/PushTestControl';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton } from '@/components/FeatureControls';
import { ConfirmAction } from '@/components/ConfirmAction';
import { QueryFeedback } from '@/components/QueryFeedback';
import { useProfile } from '@/hooks/useApi';
import { useAuth } from '@/lib/auth';
const ROLES = { MANAGER: 'Manajer', STAFF: 'Staf' };
export default function Profile() {
  const query = useProfile();
  const profile = query.data;
  const logout = useAuth((state) => state.logout);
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
          <PushTestControl />
          <FeatureButton label="Ubah password" onPress={() => router.push('/ubah-password')} />
          <FeatureButton
            label="Catat suhu manual"
            onPress={() => router.push('/temperature/new')}
          />
          <FeatureButton label="Harga pasar" onPress={() => router.push('/market-prices')} />
          {profile.role === 'MANAGER' && (
            <>
              <FeatureButton label="Laporan koperasi" onPress={() => router.push('/reports')} />
              <FeatureButton label="Kelola data koperasi" onPress={() => router.push('/manage')} />
            </>
          )}
          <ConfirmAction
            label="Keluar dari perangkat ini"
            description="Akhiri sesi aplikasi pada perangkat atau tab ini."
            refresh={query.refetch}
            execute={logout}
          />
        </>
      ) : (
        <QueryFeedback
          loading={query.isPending}
          error={query.error}
          empty="Profil tidak ditemukan."
          retry={query.refetch}
        />
      )}
    </FeaturePage>
  );
}
