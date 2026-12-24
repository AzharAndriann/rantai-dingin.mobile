import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { useConnection } from '@/lib/connection';

export function ConnectionBanner() {
  const disrupted = useConnection((state) => state.disrupted);
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  if (!disrupted) return null;
  return (
    <SafeAreaView edges={['bottom']} className="border-t border-amber-200 bg-amber-50">
      <View className="w-full max-w-[1100px] flex-row flex-wrap items-center gap-3 self-center px-4 py-2">
        <Text
          accessibilityRole="alert"
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: 220 }}
          className="text-sm leading-5 text-amber-900"
        >
          Koneksi ke server terganggu. Data terakhir mungkin belum terbaru.
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={refreshing}
          className="min-h-11 justify-center rounded-lg px-3 disabled:opacity-50"
          onPress={() => {
            if (refreshing) return;
            setRefreshing(true);
            void client
              .refetchQueries({ type: 'active' })
              .catch(() => undefined)
              .finally(() => setRefreshing(false));
          }}
        >
          <Text className="font-semibold text-amber-900">
            {refreshing ? 'Memeriksa…' : 'Muat ulang data'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
