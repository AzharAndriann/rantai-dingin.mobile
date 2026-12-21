import { ScrollView, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { QueryFeedback } from '@/components/QueryFeedback';
import { useProfile } from '@/hooks/useApi';

const PERAN = { MANAGER: 'Manajer', STAFF: 'Staf' } as const;

function Baris({ label, nilai }: { label: string; nilai: string }) {
  return (
    <View className="border-b border-slate-100 py-3">
      <Text className="text-xs text-slate-500">{label}</Text>
      <Text className="mt-1 text-base font-medium text-slate-900">{nilai}</Text>
    </View>
  );
}

export default function Profil() {
  const query = useProfile();
  const profil = query.data;

  return (
    <Screen title="Profil">
      {profil ? (
        <ScrollView contentContainerClassName="p-4">
          <View className="rounded-2xl bg-white px-4">
            <Baris label="Nama" nilai={profil.name} />
            <Baris label="Email" nilai={profil.email} />
            <Baris label="Peran" nilai={PERAN[profil.role]} />
            <Baris label="Koperasi" nilai={profil.cooperative.name} />
          </View>
        </ScrollView>
      ) : (
        <QueryFeedback
          loading={query.isPending}
          error={query.error}
          empty="Profil tidak ditemukan."
          retry={query.refetch}
        />
      )}
    </Screen>
  );
}