import { ActivityIndicator, Pressable, Text, View } from 'react-native';

export function ListFooter({
  hasMore,
  pending,
  onMore,
}: {
  hasMore: boolean;
  pending: boolean;
  onMore: () => unknown;
}) {
  if (!hasMore) return null;
  return (
    <View className="items-center py-4">
      <Pressable
        accessibilityRole="button"
        disabled={pending}
        onPress={() => {
          onMore();
        }}
        className="rounded-xl bg-sky-100 px-6 py-3"
      >
        {pending ? (
          <ActivityIndicator color="#0284c7" />
        ) : (
          <Text className="font-semibold text-sky-700">Muat lebih banyak</Text>
        )}
      </Pressable>
    </View>
  );
}
