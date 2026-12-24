import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function MetricCard({
  label,
  value,
  description,
  icon,
  tone,
  columns,
  onPress,
}: {
  label: string;
  value: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  tone: 'green' | 'blue' | 'amber' | 'slate';
  columns: 1 | 2 | 4;
  onPress?: () => void;
}) {
  const featured = tone === 'green';
  const colors = {
    green: { tint: '#ffffff', background: '#ffffff18' },
    blue: { tint: '#34738f', background: '#ebf3f9' },
    amber: { tint: '#a9762f', background: '#fcf2df' },
    slate: { tint: '#78649c', background: '#f1edf7' },
  }[tone];
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label + ': ' + value + '. ' + description}
      onPress={onPress}
      disabled={!onPress}
      className="gap-4 rounded-2xl border p-4 md:p-5"
      style={{
        flexBasis: columns === 4 ? '22%' : columns === 2 ? '44%' : '100%',
        flexGrow: 1,
        minWidth: 0,
        backgroundColor: featured ? '#1d654f' : '#ffffff',
        borderColor: featured ? '#1d654f' : '#e2e9e4',
      }}
    >
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <View
          className="h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: colors.background }}
        >
          <Ionicons name={icon} size={21} color={colors.tint} />
        </View>
        {onPress && (
          <Ionicons
            name="arrow-up-outline"
            size={16}
            color={featured ? '#c5e4d4' : '#9daaa2'}
            style={{ transform: [{ rotate: '45deg' }] }}
          />
        )}
      </View>
      <View className="gap-1.5">
        <Text
          className="text-xs font-medium leading-5"
          style={{ color: featured ? '#d0e7db' : '#78857d' }}
        >
          {label}
        </Text>
        <Text
          className="text-3xl font-bold tracking-tight"
          style={{ color: featured ? '#ffffff' : '#1c3c30' }}
        >
          {value}
        </Text>
      </View>
      <View
        className="border-t pt-3"
        style={{ borderTopColor: featured ? '#ffffff24' : '#edf1ee' }}
      >
        <Text className="text-xs leading-5" style={{ color: featured ? '#c5e0d2' : '#8b968f' }}>
          {description}
        </Text>
      </View>
    </Pressable>
  );
}
