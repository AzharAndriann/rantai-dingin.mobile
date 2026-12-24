import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { useBatchPhoto } from '@/hooks/useApi';

export function BatchPhoto({
  id,
  initiallyVisible = false,
}: {
  id: string;
  initiallyVisible?: boolean;
}) {
  const [visible, setVisible] = useState(initiallyVisible);
  const [imageError, setImageError] = useState(false);
  const query = useBatchPhoto(id, visible);
  return (
    <View className="mt-3">
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setVisible(!visible);
          setImageError(false);
        }}
      >
        <Text className="font-semibold text-sky-700">
          {visible ? 'Sembunyikan foto' : 'Lihat foto batch'}
        </Text>
      </Pressable>
      {visible && (
        <>
          {query.isPending && <ActivityIndicator className="mt-3" color="#0284c7" />}
          {query.error || imageError ? (
            <Pressable
              className="mt-3 rounded-xl bg-red-50 p-3"
              onPress={() => {
                setImageError(false);
                void query.refetch();
              }}
            >
              <Text className="text-red-600">
                {query.error?.message ?? 'Foto gagal dimuat.'} Ketuk untuk mencoba lagi.
              </Text>
            </Pressable>
          ) : (
            query.data && (
              <Image
                accessibilityLabel="Foto batch ikan"
                className="mt-3 h-48 w-full rounded-xl"
                source={{ uri: query.data.photo_url }}
                resizeMode="cover"
                onError={() => setImageError(true)}
              />
            )
          )}
        </>
      )}
    </View>
  );
}
