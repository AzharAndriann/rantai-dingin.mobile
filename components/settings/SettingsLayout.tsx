import type { ReactNode, ComponentProps } from 'react';
import { Keyboard, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';

export function SettingsPage({
  title,
  children,
  backTo = '/profil',
}: {
  title: string;
  children: ReactNode;
  backTo?: Href;
}) {
  return (
    <SafeAreaView className="flex-1 bg-[#f3f6f3]" edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View className="w-full max-w-[760px] gap-7 self-center px-5 py-5 md:px-8 md:py-8">
          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              className="h-11 w-11 items-center justify-center rounded-full border border-[#e2e9e4] bg-white active:bg-[#e9f2ec]"
              onPress={() => {
                Keyboard.dismiss();
                if (router.canGoBack()) router.back();
                else router.replace(backTo);
              }}
            >
              <Ionicons name="arrow-back" size={21} color="#19624c" />
            </Pressable>
            <Text
              accessibilityRole="header"
              className="min-w-0 flex-1 text-xl font-semibold text-[#183e32]"
            >
              {title}
            </Text>
          </View>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function SettingsGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <View className="gap-2.5">
      {label && (
        <Text className="px-1 text-xs font-semibold uppercase tracking-[1.4px] text-[#748079]">
          {label}
        </Text>
      )}
      <View className="overflow-hidden rounded-2xl border border-[#e2e9e4] bg-white">
        {children}
      </View>
    </View>
  );
}
export function SettingsRow({
  icon,
  label,
  description,
  onPress,
  last = false,
  destructive = false,
  disabled = false,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  description?: string;
  onPress: () => void;
  last?: boolean;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const color = destructive ? '#b54848' : '#19624c';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[68px] flex-row items-center gap-3.5 px-4 py-4 active:bg-[#eff5f0] disabled:opacity-40 ${last ? '' : 'border-b border-[#edf0ed]'}`}
    >
      <View
        className={`h-9 w-9 items-center justify-center rounded-xl ${destructive ? 'bg-[#fff0ef]' : 'bg-[#edf4ef]'}`}
      >
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-base font-medium" style={{ color: destructive ? color : '#254638' }}>
          {label}
        </Text>
        {description && <Text className="text-xs leading-5 text-[#748079]">{description}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={17} color={destructive ? color : '#9ba99f'} />
    </Pressable>
  );
}
