import { Alert, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';

export default function Home() {
  const { session, logout } = useAuth();
  return (
    <SafeAreaView className="flex-1 justify-center bg-slate-50 px-6">
      <Text className="text-3xl font-bold text-sky-700">SegarLaut</Text>
      <Text className="mt-3 text-slate-600">Selamat datang, {session?.user.name}.</Text>
      <Pressable
        className="mt-6 rounded-xl bg-sky-600 p-4"
        onPress={() => {
          void logout().catch(() =>
            Alert.alert('Gagal keluar', 'Penyimpanan sesi gagal dibersihkan. Coba lagi.'),
          );
        }}
      >
        <Text className="text-center font-semibold text-white">Keluar</Text>
      </Pressable>
    </SafeAreaView>
  );
}
