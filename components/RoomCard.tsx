import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { cn } from '@/lib/cn';
import { relativeTime } from '@/lib/format';
import type { Room, RoomStatus } from '@/lib/types';

const styles: Record<RoomStatus, { box: string; dot: string; label: string }> = {
  GREEN: { box: 'border-green-200 bg-green-50', dot: 'bg-green-500', label: 'Aman' },
  YELLOW: { box: 'border-yellow-300 bg-yellow-50', dot: 'bg-yellow-500', label: 'Waspada' },
  RED: { box: 'border-red-300 bg-red-50', dot: 'bg-red-500', label: 'Bahaya' },
};

export function RoomCard({ room, canViewHistory }: { room: Room; canViewHistory: boolean }) {
  const style = styles[room.status];
  const reading = room.readings[0];
  return (
    <Pressable
      accessibilityRole={canViewHistory ? 'button' : undefined}
      disabled={!canViewHistory}
      onPress={() => router.push({ pathname: '/room/[id]', params: { id: room.id } })}
      className={cn('mb-3 rounded-2xl border p-4', style.box)}
    >
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Text className="min-w-0 max-w-full shrink text-lg font-semibold text-slate-800">
          {room.name}
        </Text>
        <View className="flex-row items-center gap-2">
          <View className={cn('h-2.5 w-2.5 rounded-full', style.dot)} />
          <Text className="text-slate-700">{style.label}</Text>
        </View>
      </View>
      <Text className="mt-3 text-4xl font-bold text-slate-900">
        {reading ? `${reading.temp_c.toFixed(1)}°C` : '—'}
      </Text>
      <Text className="mt-1 text-slate-500">Batas aman {room.max_temp_c}°C</Text>
      <Text className="mt-3 text-xs text-slate-500">
        {reading ? relativeTime(reading.recorded_at) : 'Belum ada pembacaan sensor'}
        {canViewHistory ? ' · Lihat grafik suhu →' : ''}
      </Text>
    </Pressable>
  );
}
