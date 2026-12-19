import { ActivityIndicator, Pressable, Text, View } from 'react-native';

export function QueryFeedback({
  loading,
  error,
  empty,
  retry,
}: {
  loading: boolean;
  error: Error | null;
  empty: string;
  retry: () => unknown;
}) {
  return (
    <View className="items-center px-6 py-10">
      {loading ? (
        <ActivityIndicator size="large" color="#0284c7" />
      ) : (
        <>
          <Text
            accessibilityRole={error ? 'alert' : undefined}
            className={`text-center ${error ? 'text-red-600' : 'text-slate-500'}`}
          >
            {error?.message ?? empty}
          </Text>
          {error && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                retry();
              }}
              className="mt-4 rounded-xl bg-sky-100 px-5 py-3"
            >
              <Text className="font-semibold text-sky-700">Coba lagi</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}
