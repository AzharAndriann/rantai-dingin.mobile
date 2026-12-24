import { useState } from 'react';
import { Picker } from '@react-native-picker/picker';
import { Keyboard, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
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
      accessibilityState={{ disabled }}
      className="min-h-12 max-w-full shrink items-center justify-center rounded-xl bg-[#19624c] px-4 py-3 disabled:opacity-40"
    >
      <Text className="shrink text-center font-semibold text-white">{label}</Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View className="min-w-0 gap-2">
      <Text className="text-sm font-semibold text-slate-700">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        autoCorrect={false}
        className="min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900"
        textAlignVertical={props.multiline ? 'top' : 'center'}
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
    <View className="min-w-0 gap-2">
      <Text className="text-sm font-semibold text-slate-700">{label}</Text>
      <View className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Picker
          accessibilityLabel={label}
          selectedValue={value}
          onValueChange={(next) => onChange(String(next))}
          style={{ color: '#0f172a', width: '100%', minWidth: 0 }}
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
  const search = () => {
    Keyboard.dismiss();
    onSearch(text.trim());
  };
  return (
    <View className="gap-3">
      <Field
        label={placeholder}
        value={text}
        maxLength={120}
        onChangeText={setText}
        onSubmitEditing={search}
        returnKeyType="search"
      />
      <View className="flex-row flex-wrap gap-2">
        <FeatureButton label="Cari" onPress={search} />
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
