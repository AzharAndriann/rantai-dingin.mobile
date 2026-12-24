import { useState } from 'react';
import { Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import {
  ACTOR_LABELS,
  EMPTY_ACTIVITY_FILTERS,
  type ActivityFilters as Filters,
} from '@/api/activity/types';
import { validateActivityFilters } from '@/lib/activityFilters';

export function ActivityFilters({ onApply }: { onApply: (filters: Filters) => void }) {
  const [draft, setDraft] = useState<Filters>({ ...EMPTY_ACTIVITY_FILTERS });
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const field = (
    name: Exclude<keyof Filters, 'actor'>,
    label: string,
    placeholder: string,
    maxLength = 120,
  ) => (
    <View className="gap-1">
      <Text className="text-sm font-semibold text-slate-700">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={draft[name]}
        onChangeText={(value) => setDraft((current) => ({ ...current, [name]: value }))}
        placeholder={placeholder}
        maxLength={maxLength}
        autoCapitalize="none"
        autoCorrect={false}
        className="min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
      />
    </View>
  );
  const apply = () => {
    Keyboard.dismiss();
    const filters = Object.fromEntries(
      Object.entries(draft).map(([key, value]) => [key, value.trim()]),
    ) as unknown as Filters;
    const message = validateActivityFilters(filters);
    setError(message);
    if (!message) onApply(filters);
  };
  return (
    <View className="mb-4 gap-3">
      {field('search', 'Cari aktivitas', 'Tindakan, alasan, atau alat')}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
      >
        <Text className="py-2 font-semibold text-sky-700">
          {expanded ? 'Tutup filter tambahan' : 'Filter waktu, pelaku, batch, dan ruang'}
        </Text>
      </Pressable>
      {expanded && (
        <View className="gap-3">
          {field('fromDate', 'Dari tanggal (WIB)', 'YYYY-MM-DD', 10)}
          {field('toDate', 'Sampai tanggal (WIB)', 'YYYY-MM-DD', 10)}
          <Text className="font-semibold text-slate-700">Jenis pelaku</Text>
          <View className="flex-row flex-wrap gap-2">
            {(['ALL', 'AGENT', 'USER', 'SYSTEM'] as const).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: draft.actor === value }}
                onPress={() => setDraft((current) => ({ ...current, actor: value }))}
                className={
                  'rounded-full px-3 py-2 ' + (draft.actor === value ? 'bg-sky-600' : 'bg-white')
                }
              >
                <Text className={draft.actor === value ? 'text-white' : 'text-slate-700'}>
                  {value === 'ALL' ? 'Semua' : ACTOR_LABELS[value]}
                </Text>
              </Pressable>
            ))}
          </View>
          {field('actorId', 'ID pelaku', 'ID pengguna/agen (opsional)')}
          {field('action', 'Tindakan', 'Nama atau bagian tindakan')}
          {field('batchId', 'ID batch', 'Salin ID dari detail aktivitas atau batch')}
          {field('roomId', 'ID ruang', 'Salin ID dari detail aktivitas atau ruang')}
        </View>
      )}
      {error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {error}
        </Text>
      )}
      <View className="flex-row flex-wrap gap-3">
        <Pressable
          accessibilityRole="button"
          onPress={apply}
          className="min-h-12 flex-1 items-center justify-center rounded-xl bg-sky-600 px-3 py-3"
        >
          <Text className="shrink text-center font-semibold text-white">Terapkan filter</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setDraft({ ...EMPTY_ACTIVITY_FILTERS });
            setError(null);
            onApply({ ...EMPTY_ACTIVITY_FILTERS });
          }}
          className="rounded-xl bg-slate-200 px-4 py-3"
        >
          <Text className="font-semibold text-slate-700">Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}
