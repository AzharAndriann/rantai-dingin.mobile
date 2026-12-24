import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Href } from 'expo-router';
import { BackButton } from './BackButton';

export function FeaturePage({
  title,
  subtitle,
  action,
  children,
  backTo = '/',
  showBack = true,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  backTo?: Href;
  showBack?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView className="flex-1 bg-[#f3f6f3]" edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(24, insets.bottom) }}
        >
          <View className="w-full min-w-0 max-w-[1100px] gap-4 self-center p-4 md:p-7">
            {showBack && <BackButton fallback={backTo} />}
            <View className="flex-row flex-wrap items-center justify-between gap-3">
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 220, minWidth: 0 }}>
                <Text accessibilityRole="header" className="text-2xl font-bold text-[#183e32]">
                  {title}
                </Text>
                {subtitle && (
                  <Text className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</Text>
                )}
              </View>
              {action && <View className="max-w-full shrink">{action}</View>}
            </View>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
