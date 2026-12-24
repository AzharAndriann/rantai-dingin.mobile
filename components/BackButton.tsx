import { Keyboard, Pressable, Text } from 'react-native';
import { router, type Href } from 'expo-router';

export function BackButton({ fallback = '/' }: { fallback?: Href }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Kembali ke halaman sebelumnya"
      className="min-h-11 justify-center self-start rounded-lg px-2"
      onPress={() => {
        Keyboard.dismiss();
        if (router.canGoBack()) router.back();
        else router.replace(fallback);
      }}
    >
      <Text className="font-semibold text-[#19624c]">← Kembali</Text>
    </Pressable>
  );
}
