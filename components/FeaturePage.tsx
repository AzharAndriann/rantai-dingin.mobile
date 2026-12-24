import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
export function FeaturePage({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <SafeAreaView className="flex-1 bg-[#f3f6f3]" edges={['top']}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View className="w-full max-w-[1100px] gap-4 self-center p-4 md:p-7">
          <Pressable
            accessibilityRole="button"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          >
            <Text className="py-2 font-semibold text-[#19624c]">← Kembali</Text>
          </Pressable>
          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <View style={{ flex: 1, minWidth: 180 }}>
              <Text accessibilityRole="header" className="text-2xl font-bold text-[#183e32]">
                {title}
              </Text>
              {subtitle && (
                <Text className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</Text>
              )}
            </View>
            {action}
          </View>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
