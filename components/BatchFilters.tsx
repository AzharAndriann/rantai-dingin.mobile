import { useState } from 'react';
import { Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';
import {
  BATCH_STATUS_LABELS,
  STOCK_SORT_LABELS,
  DEFAULT_STOCK_FILTERS,
  type StockFilters,
  type StockOption,
} from '@/api/batch/types';

export function BatchFilters({
  rooms,
  species,
  loading,
  error,
  retry,
  onApply,
}: {
  rooms: StockOption[];
  species: StockOption[];
  loading: boolean;
  error: Error | null;
  retry: () => unknown;
  onApply: (filters: StockFilters) => void;
}) {
  const [draft, setDraft] = useState<StockFilters>({ ...DEFAULT_STOCK_FILTERS });
  const [expanded, setExpanded] = useState(false);
  const apply = () => {
    Keyboard.dismiss();
    onApply({ ...draft, search: draft.search.trim() });
  };
  const choices = (field: 'roomId' | 'speciesId', label: string, options: StockOption[]) => (
    <View className="gap-1">
      <Text className="text-sm font-semibold text-slate-700">{label}</Text>
      <View className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Picker
          accessibilityLabel={label}
          selectedValue={draft[field]}
          enabled={!loading}
          style={{ color: '#0f172a', width: '100%', minWidth: 0 }}
          dropdownIconColor="#475569"
          onValueChange={(value) => setDraft((current) => ({ ...current, [field]: String(value) }))}
        >
          <Picker.Item label={field === 'roomId' ? 'Semua ruang' : 'Semua jenis ikan'} value="" />
          {draft[field] && !options.some((option) => option.id === draft[field]) && (
            <Picker.Item label="Pilihan sebelumnya (tidak tersedia)" value={draft[field]} />
          )}
          {options.map((option) => (
            <Picker.Item key={option.id} label={option.name} value={option.id} />
          ))}
        </Picker>
      </View>
    </View>
  );
  return (
    <View className="mb-4 gap-3">
      <View className="flex-row items-center rounded-2xl border border-slate-200 bg-white pl-4">
        <Ionicons name="search" size={20} color="#94A3B8" />
        <TextInput
          accessibilityLabel="Cari batch"
        placeholder="Cari kode, nelayan, ikan, atau ruang"
        value={draft.search}
        onChangeText={(value) => setDraft((current) => ({ ...current, search: value }))}
        onSubmitEditing={apply}
        returnKeyType="search"
        maxLength={120}
        autoCorrect={false}
        autoCapitalize="none"
          className="min-h-12 min-w-0 flex-1 px-3 py-3 text-base text-slate-900"
        />
      </View>
      <Text className="text-sm font-semibold text-slate-700">Status batch</Text>
      <View className="flex-row flex-wrap gap-2">
        {(['ALL', 'IN_STORAGE', 'SOLD', 'DISCARDED'] as const).map((status) => (
          <Pressable
            key={status}
            accessibilityRole="radio"
            accessibilityState={{ selected: draft.status === status }}
            onPress={() => setDraft((current) => ({ ...current, status }))}
            className={
              'rounded-full border px-4 py-2 ' +
              (draft.status === status ? 'border-sky-600 bg-sky-600' : 'border-slate-200 bg-white')
            }
          >
            <Text
              className={draft.status === status ? 'font-semibold text-white' : 'text-slate-700'}
            >
              {status === 'ALL' ? 'Semua' : BATCH_STATUS_LABELS[status]}
            </Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        className="flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
      >
        <Ionicons name="options-outline" size={20} color="#0369A1" />
        <Text className="flex-1 font-semibold text-sky-700">
          {expanded
            ? 'Tutup filter ruang, ikan, dan urutan'
            : 'Filter ruang, jenis ikan, dan urutan'}
        </Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color="#0369A1" />
      </Pressable>
      {expanded && (
        <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          {choices('roomId', 'Ruang penyimpanan', rooms)}
          {choices('speciesId', 'Jenis ikan', species)}
          {loading && <Text className="text-sm text-slate-500">Memuat pilihan filter…</Text>}
          {error && (
            <View className="gap-2">
              <Text accessibilityRole="alert" className="text-red-600">
                Pilihan filter gagal diperbarui: {error.message}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  retry();
                }}
              >
                <Text className="font-semibold text-sky-700">Muat ulang pilihan filter</Text>
              </Pressable>
            </View>
          )}
          <Text className="text-sm font-semibold text-slate-700">Urutkan berdasarkan</Text>
          <View className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <Picker
              accessibilityLabel="Urutan batch"
              selectedValue={draft.sort}
              style={{ color: '#0f172a', width: '100%', minWidth: 0 }}
              dropdownIconColor="#475569"
              onValueChange={(value) => setDraft((current) => ({ ...current, sort: value }))}
            >
              {(Object.keys(STOCK_SORT_LABELS) as StockFilters['sort'][]).map((sort) => (
                <Picker.Item key={sort} label={STOCK_SORT_LABELS[sort]} value={sort} />
              ))}
            </Picker>
          </View>
        </View>
      )}
      <View className="flex-row flex-wrap gap-3">
        <Pressable
          accessibilityRole="button"
          onPress={apply}
          className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-sky-600 px-3 py-3 active:bg-sky-700"
        >
          <Ionicons name="checkmark" size={18} color="white" />
          <Text className="shrink text-center font-semibold text-white">Terapkan</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          className="min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 active:bg-slate-100"
          onPress={() => {
            setDraft({ ...DEFAULT_STOCK_FILTERS });
            onApply({ ...DEFAULT_STOCK_FILTERS });
          }}
        >
          <Text className="font-semibold text-slate-700">Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}
