import { BatchSaveError } from '@/api/batch/operations';
import { FeatureButton } from '@/components/FeatureControls';
import { batchPhotoFormData } from '@/lib/batch-photo-form';
import { useRef, useState } from 'react';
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
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { QueryFeedback } from '@/components/QueryFeedback';
import { cn } from '@/lib/cn';
import { useRoomModule } from '@/api/room';
import { useBatchModule } from '@/api/batch';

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
            accessibilityState={{
              selected: value === option.id,
            }}
            disabled={disabled}
            onPress={() => onChange(option.id)}
            className={cn(
              'min-h-12 max-w-full shrink rounded-xl border px-4 py-3',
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
  const saving = useRef(false);
  const [uncertain, setUncertain] = useState(false);
  const headerHeight = useHeaderHeight();

  // API Modules
  const { useListRooms } = useRoomModule();

  const { useListSpecies, useCreateBatch } = useBatchModule();

  // Fetch data
  const rooms = useListRooms({
    page: 1,
    page_size: 100,
  });

  const species = useListSpecies({
    page: 1,
    page_size: 100,
  });

  // Mutation
  const { mutate: createBatch, isPending, error } = useCreateBatch();

  // Form state
  const [code, setCode] = useState('');
  const [fisherman, setFisherman] = useState('');
  const [weight, setWeight] = useState('');
  const [roomId, setRoomId] = useState('');
  const [speciesId, setSpeciesId] = useState('');

  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const [picking, setPicking] = useState(false);

  const weightKg = Number(weight.replace(',', '.'));

  // API response data
  const roomOptions = rooms.data?.data ?? [];
  const speciesOptions = species.data?.data ?? [];

  const loading = rooms.isLoading || species.isLoading;

  const dependencyError = rooms.error ?? species.error;

  // Form validation
  const valid =
    !!code.trim() &&
    !!fisherman.trim() &&
    !!roomId &&
    !!speciesId &&
    Number.isFinite(weightKg) &&
    weightKg > 0 &&
    weightKg <= 100_000;

  // Pick photo
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoMessage = (title: string, message: string) => {
    if (Platform.OS === 'web') setPhotoError(title + ': ' + message);
    else Alert.alert(title, message);
  };
  async function pickPhoto(camera: boolean) {
    setPicking(true);

    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        throw new Error('Izin kamera atau galeri diperlukan untuk memilih foto.');
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: true,
      };

      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled) return;

      const asset = result.assets[0];

      if (!asset) return;

      // Maximum 5 MB
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        photoMessage('Foto terlalu besar', 'Ukuran foto maksimal 5 MB.');
        return;
      }

      // Validate MIME type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

      if (asset.mimeType && !allowedTypes.includes(asset.mimeType)) {
        photoMessage('Format tidak didukung', 'Gunakan foto JPEG, PNG, atau WebP.');
        return;
      }

      setPhoto(asset);
      setPhotoError(null);
    } catch (error) {
      photoMessage(
        'Foto tidak dapat dipilih',
        error instanceof Error ? error.message : 'Coba lagi.',
      );
    } finally {
      setPicking(false);
    }
  }

  // Select photo source
  function showPhotoOptions() {
    if (Platform.OS === 'web') {
      void pickPhoto(false);
      return;
    }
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
      {
        text: 'Batal',
        style: 'cancel',
      },
    ]);
  }

  // Submit batch
  function submit() {
    if (!valid || isPending || picking || saving.current || uncertain || loading || dependencyError)
      return;

    // Create FormData
    let formData: FormData | undefined;
    try {
      formData = photo ? batchPhotoFormData(photo) : undefined;
      setPhotoError(null);
    } catch (failure) {
      setPhotoError(failure instanceof Error ? failure.message : 'Foto tidak dapat disiapkan.');
      return;
    }

    saving.current = true;
    createBatch(
      {
        code: code.trim(),
        fisherman_name: fisherman.trim(),
        weight_kg: weightKg,
        room_id: roomId,
        species_id: speciesId,
        received_at: new Date().toISOString(),
        formData,
      },
      {
        onError: (failure) => setUncertain(failure instanceof BatchSaveError && failure.uncertain),
        onSettled: () => {
          saving.current = false;
        },
        onSuccess: () => {
          if (Platform.OS === 'web') {
            router.replace('/batch');
            return;
          }
          Alert.alert('Berhasil', 'Batch berhasil ditambahkan.', [
            {
              text: 'OK',
              onPress: () => router.replace('/(app)/batch'),
            },
          ]);
        },
      },
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        contentContainerClassName="p-4"
        contentContainerStyle={{
          width: '100%',
          maxWidth: 760,
          alignSelf: 'center',
          paddingBottom: insets.bottom + 32,
        }}
      >
        <Text className="mb-6 text-slate-500">
          Catat ikan masuk untuk memantau umur simpan dan prioritas penjualan.
        </Text>

        {/* Kode Batch */}
        <Text className="mb-2 font-semibold text-slate-700">Kode batch</Text>

        <TextInput
          accessibilityLabel="Kode batch"
          className="mb-5 min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900"
          placeholder="Contoh: TUNA-001"
          maxLength={80}
          autoCapitalize="characters"
          value={code}
          onChangeText={setCode}
          editable={!isPending}
        />

        {/* Nama Nelayan */}
        <Text className="mb-2 font-semibold text-slate-700">Nama nelayan</Text>

        <TextInput
          accessibilityLabel="Nama nelayan"
          className="mb-5 min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900"
          placeholder="Nama pemasok ikan"
          maxLength={120}
          value={fisherman}
          onChangeText={setFisherman}
          editable={!isPending}
        />

        {/* Berat */}
        <Text className="mb-2 font-semibold text-slate-700">Berat (kg)</Text>

        <TextInput
          accessibilityLabel="Berat dalam kilogram"
          className="mb-2 min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900"
          placeholder="Contoh: 25,5"
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={setWeight}
          editable={!isPending}
        />

        <Text className="mb-5 text-xs text-slate-500">Lebih dari 0 dan maksimal 100.000 kg.</Text>

        {/* Species & Room */}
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
        ) : roomOptions.length === 0 || speciesOptions.length === 0 ? (
          <Text className="mb-5 text-red-600">
            Ruang dan jenis ikan harus tersedia di backend sebelum batch dapat dibuat.
          </Text>
        ) : (
          <>
            <Choices
              label="Jenis ikan"
              options={speciesOptions}
              value={speciesId}
              onChange={setSpeciesId}
              disabled={isPending}
            />

            <Choices
              label="Ruang penyimpanan"
              options={roomOptions}
              value={roomId}
              onChange={setRoomId}
              disabled={isPending}
            />
          </>
        )}

        {/* Photo */}
        <Text className="mb-2 font-semibold text-slate-700">Foto batch (opsional)</Text>

        <Text className="mb-3 text-xs text-slate-500">JPEG, PNG, atau WebP, maksimal 5 MB.</Text>

        {photo && (
          <Image
            source={{ uri: photo.uri }}
            accessibilityLabel="Pratinjau foto batch"
            resizeMode="cover"
            className="mb-3 h-48 w-full rounded-2xl"
          />
        )}

        <View className="mb-6 flex-row flex-wrap gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={isPending || picking}
            onPress={showPhotoOptions}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 disabled:opacity-50"
          >
            <Text className="font-semibold text-sky-700">
              {picking ? 'Membuka…' : photo ? 'Ganti foto' : 'Tambahkan foto'}
            </Text>
          </Pressable>

          {photo && (
            <Pressable
              accessibilityRole="button"
              disabled={isPending || picking}
              onPress={() => setPhoto(null)}
              className="px-4 py-3"
            >
              <Text className="text-red-600">Hapus foto</Text>
            </Pressable>
          )}
        </View>

        {/* Error */}
        {photoError && (
          <Text accessibilityRole="alert" className="mb-4 text-red-600">
            {photoError}
          </Text>
        )}
        {error && (
          <Text accessibilityRole="alert" className="mb-4 text-red-600">
            {error.message}
          </Text>
        )}

        {uncertain && (
          <View className="mb-4 gap-3">
            <Text accessibilityRole="alert" className="text-amber-700">
              Hasil penyimpanan belum pasti. Periksa daftar/detail batch sebelum mencoba lagi agar
              tidak menyimpan dua kali.
            </Text>
            <FeatureButton label="Periksa batch" onPress={() => router.replace('/batch')} />
          </View>
        )}
        {/* Submit */}
        <Pressable
          accessibilityRole="button"
          disabled={!valid || isPending || picking || loading || !!dependencyError || uncertain}
          onPress={submit}
          className="items-center rounded-xl bg-sky-600 py-4 disabled:opacity-50"
        >
          {isPending ? (
            <View className="flex-row items-center gap-2">
              <ActivityIndicator color="white" />

              <Text className="font-semibold text-white">Menyimpan batch...</Text>
            </View>
          ) : (
            <Text className="font-semibold text-white">Simpan batch</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
