import { Text, View } from 'react-native';

export default function Home() {
  return (
    <View className="flex-1 items-center justify-center bg-slate-50 px-6">
      <Text className="text-3xl font-bold text-sky-700">SegarLaut</Text>
      <Text className="mt-2 text-center text-slate-500">
        Pengawas rantai dingin koperasi nelayan
      </Text>
    </View>
  );
}
