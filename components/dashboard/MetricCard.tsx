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
  const colors = {
    green: { tint: '#19624c', background: '#e9f4ee' },
    blue: { tint: '#286386', background: '#eaf3f9' },
    amber: { tint: '#a36a14', background: '#fcf2de' },
    slate: { tint: '#626d78', background: '#eef1f5' },
  }[tone];
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      className="gap-3 rounded-2xl border border-[#e1e9e5] bg-white p-5"
      style={{
        flexBasis: columns === 4 ? '22%' : columns === 2 ? '45%' : '100%',
        flexGrow: 1,
        minWidth: 0,
      }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-sm font-medium text-slate-500">{label}</Text>
        <View style={{ backgroundColor: colors.background }} className="rounded-xl p-2.5">
          <Ionicons name={icon} size={20} color={colors.tint} />
        </View>
      </View>
      <Text className="text-3xl font-bold tracking-tight text-[#183e32]">{value}</Text>
      <View className="flex-row items-center gap-2">
        <Text className="flex-1 text-xs leading-5 text-slate-500">{description}</Text>
        {onPress && <Ionicons name="arrow-forward" size={16} color={colors.tint} />}
      </View>
    </Pressable>
  );
}
