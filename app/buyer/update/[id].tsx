import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';

import { BuyerPayload } from '@/api/buyer/types';
import { useBuyerModule } from '@/api/buyer';
import { useBatchModule } from '@/api/batch';
import { SpeciesQuery } from '@/api/batch/types';

import { QueryFeedback } from '@/components/QueryFeedback';
import { cn } from '@/lib/cn';


export const BUYER_CHANNELS = [
  {
    name: 'Whatsapp',
    value: 'whatsapp',
  },
  {
    name: 'Email',
    value: 'email',
  },
] as const;

export default function UpdateBuyer() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { useDetailBuyer, useUpdateBuyer } = useBuyerModule();
  const { useListSpecies } = useBatchModule();

  const detail = useDetailBuyer(id);
  const update = useUpdateBuyer(id);

  const speciesQuery: SpeciesQuery = {
    page: 1,
    page_size: 100,
  };

  const species = useListSpecies(speciesQuery);
  const speciesList = species.data?.data ?? [];

  const buyer = detail.data;

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [channel, setChannel] = useState('');
  const [interestedSpecies, setInterestedSpecies] = useState<string[]>([]);
  const [offeredPrice, setOfferedPrice] = useState('');
  const [error, setError] = useState('');

  // Mengisi form dengan data buyer
  useEffect(() => {
    if (!buyer) return;

    setName(buyer.name);
    setContact(buyer.contact);
    setChannel(buyer.channel);
    setInterestedSpecies(buyer.interested_species);
    setOfferedPrice(String(buyer.offered_price_per_kg));
  }, [buyer]);

  const price = Number(offeredPrice);

  const valid =
    !!name.trim() &&
    !!contact.trim() &&
    !!channel.trim() &&
    interestedSpecies.length > 0 &&
    Number.isFinite(price) &&
    price > 0;

  // Toggle jenis ikan
  const toggleSpecies = (id: string) => {
    setInterestedSpecies((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id],
    );
  };

  // Submit update
  const submit = () => {
    if (!valid || update.isPending) return;

    setError('');

    const payload: BuyerPayload = {
      name: name.trim(),
      contact: contact.trim(),
      channel: channel.trim(),
      interested_species: interestedSpecies,
      offered_price_per_kg: price,
    };

    update.mutate(payload, {
      onSuccess: () => {
        Alert.alert(
          'Berhasil',
          'Buyer berhasil diperbarui.',
          [
            {
              text: 'OK',
              onPress: () => router.back(),
            },
          ],
        );
      },
      onError: (error) => {
        setError(
          error.response?.data?.message ??
            'Gagal memperbarui buyer.',
        );

        console.log('Failed to update buyer:', error);
      },
    });
  };

  // Loading dan error detail buyer
  if (detail.isLoading || detail.isError || !buyer) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 p-4">
        <QueryFeedback
          loading={detail.isLoading}
          error={detail.error}
          empty="Buyer tidak ditemukan."
          retry={() => {
            void detail.refetch();
          }}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="p-4"
        contentContainerStyle={{
          paddingBottom: insets.bottom + 24,
        }}
      >
        <Text className="mb-6 text-slate-500">
          Perbarui informasi buyer dan penawaran harga ikan.
        </Text>

        {/* Nama Buyer */}
        <Text className="mb-2 font-semibold text-slate-700">
          Nama buyer
        </Text>

        <TextInput
          accessibilityLabel="Nama buyer"
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder="Contoh: PT Laut Sejahtera"
          value={name}
          onChangeText={setName}
          maxLength={120}
          editable={!update.isPending}
        />

        {/* Contact */}
        <Text className="mb-2 font-semibold text-slate-700">
          Kontak
        </Text>

        <TextInput
          accessibilityLabel="Kontak buyer"
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
          placeholder={
            channel === 'email'
              ? 'Contoh: buyer@email.com'
              : 'Contoh: 081234567890'
          }
          keyboardType={
            channel === 'email' ? 'email-address' : 'phone-pad'
          }
          autoCapitalize="none"
          value={contact}
          onChangeText={setContact}
          editable={!update.isPending}
        />

        {/* Channel */}
        <Text className="mb-2 font-semibold text-slate-700">
          Channel
        </Text>

        <View className="mb-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <Picker
            selectedValue={channel}
            onValueChange={(value) => setChannel(value)}
            enabled={!update.isPending}
            style={{
              color: channel ? '#0f172a' : '#94a3b8',
            }}
          >
            <Picker.Item
              label="Pilih channel"
              value=""
              enabled={false}
            />

            {BUYER_CHANNELS.map((item) => (
              <Picker.Item
                key={item.value}
                label={item.name}
                value={item.value}
              />
            ))}
          </Picker>
        </View>

        {/* Offered Price */}
        <Text className="mb-2 font-semibold text-slate-700">
          Harga penawaran per kg
        </Text>

        <View className="mb-5 flex-row items-center rounded-xl border border-slate-200 bg-white px-4">
          <Text className="mr-3 font-semibold text-slate-500">
            Rp
          </Text>

          <TextInput
            accessibilityLabel="Harga penawaran per kilogram"
            className="flex-1 py-3 text-slate-900"
            placeholder="Contoh: 35000"
            keyboardType="number-pad"
            value={offeredPrice}
            onChangeText={(value) =>
              setOfferedPrice(value.replace(/[^0-9]/g, ''))
            }
            editable={!update.isPending}
          />

          <Text className="text-slate-500">/kg</Text>
        </View>

        {/* Interested Species */}
        <Text className="mb-2 font-semibold text-slate-700">
          Jenis ikan yang diminati
        </Text>

        <Text className="mb-3 text-xs text-slate-500">
          Pilih satu atau beberapa jenis ikan.
        </Text>

        {species.isLoading || species.isError ? (
          <QueryFeedback
            loading={species.isLoading}
            error={species.error}
            empty=""
            retry={() => {
              void species.refetch();
            }}
          />
        ) : speciesList.length === 0 ? (
          <Text className="mb-5 text-red-600">
            Jenis ikan belum tersedia.
          </Text>
        ) : (
          <View className="mb-5 flex-row flex-wrap gap-2">
            {speciesList.map((item) => {
              const selected = interestedSpecies.includes(item.id);

              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  disabled={update.isPending}
                  onPress={() => toggleSpecies(item.id)}
                  className={cn(
                    'flex-row items-center gap-2 rounded-xl border px-4 py-3',
                    selected
                      ? 'border-sky-600 bg-sky-50'
                      : 'border-slate-200 bg-white',
                  )}
                >
                  {selected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#0284c7"
                    />
                  )}

                  <Text
                    className={
                      selected
                        ? 'font-semibold text-sky-700'
                        : 'text-slate-700'
                    }
                  >
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Error */}
        {error && (
          <Text
            accessibilityRole="alert"
            className="mb-4 text-red-600"
          >
            {error}
          </Text>
        )}

        {/* Submit */}
        <Pressable
          accessibilityRole="button"
          disabled={
            !valid ||
            update.isPending ||
            species.isLoading ||
            species.isError ||
            speciesList.length === 0
          }
          onPress={submit}
          className="items-center rounded-xl bg-sky-600 py-4 disabled:opacity-50"
        >
          {update.isPending ? (
            <ActivityIndicator color="white" />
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