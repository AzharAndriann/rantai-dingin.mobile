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
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { QueryFeedback } from '@/components/QueryFeedback';
import { cn } from '@/lib/cn';
import { useRoomModule } from '@/api/room';
import { useBatchModule } from '@/api/batch';
import { Batch } from '@/api/batch/types';
import { useAuth } from '@/lib/auth';
import { Ionicons } from '@expo/vector-icons';

// Choices Component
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
        
      <Text className="mb-2 font-semibold text-slate-700">
        {label}
      </Text>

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
              'rounded-xl border px-4 py-3',
              value === option.id
                ? 'border-sky-600 bg-sky-50'
                : 'border-slate-200 bg-white',
            )}
          >
            <Text
              className={
                value === option.id
                  ? 'font-semibold text-sky-700'
                  : 'text-slate-700'
              }
            >
              {option.name}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Main Page
export default function EditBatch() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { useDetailBatch } = useBatchModule();

  const batch = useDetailBatch(id);

  if (batch.isLoading || batch.isError) {
    return (
      <QueryFeedback
        loading={batch.isLoading}
        error={batch.error}
        empty=""
        retry={() => void batch.refetch()}
      />
    );
  }

  if (!batch.data) {
    return (
      <View className="flex-1 items-center justify-center">
        <Text className="text-slate-500">
          Batch tidak ditemukan.
        </Text>
      </View>
    );
  }

  return (
    <EditBatchForm
      id={id}
      batch={batch.data}
    />
  );
}

// Edit Batch Form
function EditBatchForm({
  id,
  batch,
}: {
  id: string;
  batch: Batch;
}) {
  const insets = useSafeAreaInsets();

  const token = useAuth((state) => state.session?.token);

  // API Modules
  const { useListRooms } = useRoomModule();

  const {
    useListSpecies,
    useEditBatch,
  } = useBatchModule();

  // Fetch dependencies
  const rooms = useListRooms({
    page: 1,
    page_size: 100,
  });

  const species = useListSpecies({
    page: 1,
    page_size: 100,
  });

  // Mutation
  const {
    mutate: editBatch,
    isPending,
    error,
  } = useEditBatch();

  // Form state
  const [code, setCode] = useState(batch.code);

  const [fisherman, setFisherman] = useState(
    batch.fisherman_name,
  );

  const [weight, setWeight] = useState(
    String(batch.weight_kg),
  );

  const [roomId, setRoomId] = useState(batch.room_id);

  const [speciesId, setSpeciesId] = useState(
    batch.species_id,
  );

  // Hanya menyimpan foto baru
  const [photo, setPhoto] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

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
  async function pickPhoto(camera: boolean) {
    setPicking(true);

    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        throw new Error(
          'Izin kamera atau galeri diperlukan untuk memilih foto.',
        );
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
        Alert.alert(
          'Foto terlalu besar',
          'Ukuran foto maksimal 5 MB.',
        );
        return;
      }

      // Validate MIME type
      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
      ];

      if (
        asset.mimeType &&
        !allowedTypes.includes(asset.mimeType)
      ) {
        Alert.alert(
          'Format tidak didukung',
          'Gunakan foto JPEG, PNG, atau WebP.',
        );
        return;
      }

      setPhoto(asset);
    } catch (error) {
      Alert.alert(
        'Foto tidak dapat dipilih',
        error instanceof Error
          ? error.message
          : 'Coba lagi.',
      );
    } finally {
      setPicking(false);
    }
  }

  // Select photo source
  function showPhotoOptions() {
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

  // Submit edit batch
  function submit() {
    if (
      !valid ||
      isPending ||
      picking ||
      loading ||
      dependencyError
    ) {
      return;
    }

    let formData: FormData | undefined;

    // Upload hanya jika ada foto baru
    if (photo) {
      formData = new FormData();

      formData.append(
        'file',
        {
          uri: photo.uri,
          name: photo.fileName ?? `batch-${Date.now()}.jpg`,
          type: photo.mimeType ?? 'image/jpeg',
        } as any,
      );
    }

    editBatch(
      {
        id,
        code: code.trim(),
        fisherman_name: fisherman.trim(),
        weight_kg: weightKg,
        room_id: roomId,
        species_id: speciesId,

        // Pertahankan waktu penerimaan lama
        received_at: batch.received_at,

        // Photo key lama
        photo_key: batch.photo_url,

        // Undefined jika foto tidak berubah
        formData,
      },
      {
        onSuccess: () => {
          Alert.alert(
            'Berhasil',
            'Batch berhasil diperbarui.',
            [
              {
                text: 'OK',
                onPress: () => router.replace('/(app)/batch'),
              },
            ],
          );
        },
      },
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
        <View
        className="flex-row items-center border-b border-slate-200 bg-white px-4 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          onPress={() => router.back()}
          className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:bg-slate-200"
        >
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </Pressable>

        <Text className="text-xl font-bold text-slate-900">edit {batch.code}</Text>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="p-4"
        contentContainerStyle={{
          paddingBottom: insets.bottom + 24,
        }}
      >
        <Text className="mb-6 text-slate-500">
          Perbarui informasi batch ikan.
        </Text>

        {/* Kode Batch */}
        <Text className="mb-2 font-semibold text-slate-700">
          Kode batch
        </Text>

        <TextInput
          accessibilityLabel="Kode batch"
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder="Contoh: TUNA-001"
          maxLength={80}
          autoCapitalize="characters"
          value={code}
          onChangeText={setCode}
          editable={!isPending}
        />

        {/* Nama Nelayan */}
        <Text className="mb-2 font-semibold text-slate-700">
          Nama nelayan
        </Text>

        <TextInput
          accessibilityLabel="Nama nelayan"
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder="Nama pemasok ikan"
          maxLength={120}
          value={fisherman}
          onChangeText={setFisherman}
          editable={!isPending}
        />

        {/* Berat */}
        <Text className="mb-2 font-semibold text-slate-700">
          Berat (kg)
        </Text>

        <TextInput
          accessibilityLabel="Berat dalam kilogram"
          className="mb-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder="Contoh: 25,5"
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={setWeight}
          editable={!isPending}
        />

        <Text className="mb-5 text-xs text-slate-500">
          Lebih dari 0 dan maksimal 100.000 kg.
        </Text>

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
        ) : roomOptions.length === 0 ||
          speciesOptions.length === 0 ? (
          <Text className="mb-5 text-red-600">
            Ruang dan jenis ikan harus tersedia di backend
            sebelum batch dapat diperbarui.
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
        <Text className="mb-2 font-semibold text-slate-700">
          Foto batch
        </Text>

        <Text className="mb-3 text-xs text-slate-500">
          JPEG, PNG, atau WebP, maksimal 5 MB.
        </Text>

        {/* Preview foto lama atau baru */}
        {photo ? (
          <Image
            source={{ uri: photo.uri }}
            accessibilityLabel="Pratinjau foto baru"
            resizeMode="cover"
            className="mb-3 h-48 w-full rounded-2xl"
          />
        ) : batch.photo_url ? (
          <Image
            source={{
              uri: batch.photo_url,
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }}
            accessibilityLabel="Foto batch sebelumnya"
            resizeMode="cover"
            className="mb-3 h-48 w-full rounded-2xl"
            onError={(event) => {
              console.log(
                'Failed to load batch photo:',
                event.nativeEvent.error,
              );
            }}
          />
        ) : null}

        {/* Photo Actions */}
        <View className="mb-6 flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={isPending || picking}
            onPress={showPhotoOptions}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 disabled:opacity-50"
          >
            <Text className="font-semibold text-sky-700">
              {picking
                ? 'Membuka…'
                : batch.photo_url || photo
                  ? 'Ganti foto'
                  : 'Tambahkan foto'}
            </Text>
          </Pressable>

          {photo && (
            <Pressable
              accessibilityRole="button"
              disabled={isPending || picking}
              onPress={() => setPhoto(null)}
              className="px-4 py-3"
            >
              <Text className="text-red-600">
                Batalkan foto baru
              </Text>
            </Pressable>
          )}
        </View>

        {/* Error */}
        {error && (
          <Text
            accessibilityRole="alert"
            className="mb-4 text-red-600"
          >
            {error.response?.data?.message || error.message}
          </Text>
        )}

        {/* Submit */}
        <Pressable
          accessibilityRole="button"
          disabled={
            !valid ||
            isPending ||
            picking ||
            loading ||
            !!dependencyError ||
            roomOptions.length === 0 ||
            speciesOptions.length === 0
          }
          onPress={submit}
          className="items-center rounded-xl bg-sky-600 py-4 disabled:opacity-50"
        >
          {isPending ? (
            <View className="flex-row items-center gap-2">
              <ActivityIndicator color="white" />

              <Text className="font-semibold text-white">
                Memperbarui batch...
              </Text>
            </View>
          ) : (
            <Text className="font-semibold text-white">
              Simpan perubahan
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}