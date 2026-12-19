import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCreateBatch, useRooms, useSpecies } from '@/hooks/useApi';
import { QueryFeedback } from '@/components/QueryFeedback';
import { cn } from '@/lib/cn';

function Choices({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <View className="mb-5">
      <Text className="mb-2 font-semibold text-slate-700">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: value === option.id }}
            disabled={disabled}
            onPress={() => onChange(option.id)}
            className={cn(
              'rounded-xl border px-4 py-3',
              value === option.id ? 'border-sky-600 bg-sky-50' : 'border-slate-200 bg-white',
            )}
          >
            <Text className={value === option.id ? 'font-semibold text-sky-700' : 'text-slate-700'}>
              {option.name}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function NewBatch() {
  const insets = useSafeAreaInsets();
  const rooms = useRooms();
  const species = useSpecies();
  const create = useCreateBatch();
  const [code, setCode] = useState('');
  const [fisherman, setFisherman] = useState('');
  const [weight, setWeight] = useState('');
  const [roomId, setRoomId] = useState('');
  const [speciesId, setSpeciesId] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [picking, setPicking] = useState(false);
  const weightKg = Number(weight.replace(',', '.'));
  const valid =
    !!code.trim() &&
    !!fisherman.trim() &&
    !!roomId &&
    !!speciesId &&
    Number.isFinite(weightKg) &&
    weightKg > 0 &&
    weightKg <= 100_000;

  async function pickPhoto(camera: boolean) {
    setPicking(true);
    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted)
        throw new Error('Izin kamera atau galeri diperlukan untuk memilih foto.');
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: true,
      };
      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) setPhoto(result.assets[0] ?? null);
    } catch (error) {
      Alert.alert(
        'Foto tidak dapat dipilih',
        error instanceof Error ? error.message : 'Coba lagi.',
      );
    } finally {
      setPicking(false);
    }
  }

  const submit = () => {
    if (!valid || create.isPending || picking) return;
    create.mutate(
      {
        code: code.trim(),
        fisherman_name: fisherman.trim(),
        weight_kg: weightKg,
        room_id: roomId,
        species_id: speciesId,
        ...(photo ? { photo } : {}),
      },
      { onSuccess: () => router.replace('/(app)/batch') },
    );
  };

  const dependencyError = rooms.error ?? species.error;
  const loading = rooms.isPending || species.isPending;
  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="p-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <Text className="mb-6 text-slate-500">
          Catat ikan masuk untuk memantau umur simpan dan prioritas penjualan.
        </Text>
        <Text className="mb-2 font-semibold text-slate-700">Kode batch</Text>
        <TextInput
          accessibilityLabel="Kode batch"
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder="Contoh: TUNA-001"
          maxLength={80}
          autoCapitalize="characters"
          value={code}
          onChangeText={setCode}
          editable={!create.isPending}
        />
        <Text className="mb-2 font-semibold text-slate-700">Nama nelayan</Text>
        <TextInput
          accessibilityLabel="Nama nelayan"
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder="Nama pemasok ikan"
          maxLength={120}
          value={fisherman}
          onChangeText={setFisherman}
          editable={!create.isPending}
        />
        <Text className="mb-2 font-semibold text-slate-700">Berat (kg)</Text>
        <TextInput
          accessibilityLabel="Berat dalam kilogram"
          className="mb-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder="Contoh: 25,5"
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={setWeight}
          editable={!create.isPending}
        />
        <Text className="mb-5 text-xs text-slate-500">Lebih dari 0 dan maksimal 100.000 kg.</Text>
        {loading || dependencyError ? (
          <QueryFeedback
            loading={loading}
            error={dependencyError}
            empty=""
            retry={() => {
              void rooms.refetch();
              void species.refetch();
            }}
          />
        ) : !rooms.data?.length || !species.data?.length ? (
          <Text className="mb-5 text-red-600">
            Ruang dan jenis ikan harus tersedia di backend sebelum batch dapat dibuat.
          </Text>
        ) : (
          <>
            <Choices
              label="Jenis ikan"
              options={species.data}
              value={speciesId}
              onChange={setSpeciesId}
              disabled={create.isPending}
            />
            <Choices
              label="Ruang penyimpanan"
              options={rooms.data}
              value={roomId}
              onChange={setRoomId}
              disabled={create.isPending}
            />
          </>
        )}
        <Text className="mb-2 font-semibold text-slate-700">Foto batch (opsional)</Text>
        <Text className="mb-3 text-xs text-slate-500">JPEG, PNG, atau WebP, maksimal 5 MB.</Text>
        {photo && (
          <Image
            source={{ uri: photo.uri }}
            accessibilityLabel="Pratinjau foto batch"
            className="mb-3 h-48 w-full rounded-2xl"
          />
        )}
        <View className="mb-6 flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={create.isPending || picking}
            onPress={() =>
              Alert.alert('Foto batch', 'Pilih sumber foto', [
                {
                  text: 'Kamera',
                  onPress: () => {
                    void pickPhoto(true);
                  },
                },
                {
                  text: 'Galeri',
                  onPress: () => {
                    void pickPhoto(false);
                  },
                },
                { text: 'Batal', style: 'cancel' },
              ])
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 disabled:opacity-50"
          >
            <Text className="font-semibold text-sky-700">
              {picking ? 'Membuka…' : photo ? 'Ganti foto' : 'Tambahkan foto'}
            </Text>
          </Pressable>
          {photo && (
            <Pressable
              accessibilityRole="button"
              disabled={create.isPending || picking}
              onPress={() => setPhoto(null)}
              className="px-4 py-3"
            >
              <Text className="text-red-600">Hapus foto</Text>
            </Pressable>
          )}
        </View>
        {create.error && (
          <Text accessibilityRole="alert" className="mb-4 text-red-600">
            {create.error.message} Jika koneksi terputus, periksa daftar batch sebelum mencoba
            kembali.
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={!valid || create.isPending || picking || loading || !!dependencyError}
          onPress={submit}
          className="items-center rounded-xl bg-sky-600 py-4 disabled:opacity-50"
        >
          {create.isPending ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="font-semibold text-white">Simpan batch</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
