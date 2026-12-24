import { useState } from 'react';
import { Picker } from '@react-native-picker/picker';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
export function FeatureButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className="items-center rounded-xl bg-[#19624c] px-4 py-3 disabled:opacity-40"
    >
      <Text className="font-semibold text-white">{label}</Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-slate-700">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        autoCorrect={false}
        className="min-h-12 rounded-xl border border-slate-200 bg-white px-3 py-3 text-slate-900"
        {...props}
      />
    </View>
  );
}
export function SelectField({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: string;
  choices: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-slate-700">{label}</Text>
      <View className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Picker
          accessibilityLabel={label}
          selectedValue={value}
          onValueChange={(next) => onChange(String(next))}
          style={{ color: '#0f172a' }}
        >
          {choices.map((choice) => (
            <Picker.Item key={choice.value} label={choice.label} value={choice.value} />
          ))}
        </Picker>
      </View>
    </View>
  );
}
export function ListSearch({
  onSearch,
  placeholder = 'Cari data',
  statuses,
}: {
  onSearch: (search: string) => void;
  placeholder?: string;
  statuses?: string[];
}) {
  const [text, setText] = useState('');
  return (
    <View className="gap-3">
      <Field
        label={placeholder}
        value={text}
        maxLength={120}
        onChangeText={setText}
        onSubmitEditing={() => onSearch(text.trim())}
        returnKeyType="search"
      />
      <View className="flex-row flex-wrap gap-2">
        <FeatureButton label="Cari" onPress={() => onSearch(text.trim())} />
        <FeatureButton
          label="Semua"
          onPress={() => {
            setText('');
            onSearch('');
          }}
        />
        {statuses?.map((status) => (
          <FeatureButton
            key={status}
            label={status}
            onPress={() => {
              setText(status);
              onSearch(status);
            }}
          />
        ))}
      </View>
    </View>
  );
}
