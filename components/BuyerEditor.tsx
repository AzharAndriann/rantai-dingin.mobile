import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useBuyerModule } from '@/api/buyer';
import type { Buyer } from '@/api/buyer/types';
import type { Species } from '@/api/batch/types';
import { ApiRequestError } from '@/api/request';
import { QueryFeedback } from './QueryFeedback';
import { checkedBuyerInput } from '@/api/buyer/validation';
import { Field, FeatureButton, SelectField } from './FeatureControls';
function BuyerForm({ item, species }: { item: Buyer | null; species: Species[] }) {
  const { useSaveBuyer } = useBuyerModule();
  const save = useSaveBuyer();
  const [name, setName] = useState(item?.name ?? '');
  const [contact, setContact] = useState(item?.contact ?? '');
  const [channel, setChannel] = useState(item?.channel === 'email' ? 'email' : 'whatsapp');
  const [price, setPrice] = useState(
    item?.offered_price_per_kg == null ? '' : String(item.offered_price_per_kg),
  );
  const [selected, setSelected] = useState(() =>
    species
      .filter(
        (value) =>
          item?.interested_species.includes(value.id) ||
          item?.interested_species.includes(value.name),
      )
      .map((value) => value.id),
  );
  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const submit = async () => {
    if (lock.current || uncertain) return;
    const amount = price.trim() ? Number(price) : null;
    if (
      !name.trim() ||
      contact.trim().length < 3 ||
      contact.trim().length > 254 ||
      (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim())) ||
      (amount !== null && (!Number.isSafeInteger(amount) || amount <= 0 || amount > 100000000))
    ) {
      setError(
        'Isi nama dan kontak valid. Harga opsional harus bilangan bulat Rp1–100.000.000/kg.',
      );
      return;
    }
    lock.current = true;
    setError(null);
    try {
      await save.mutateAsync({
        id: item?.id,
        values: checkedBuyerInput({
          name: name.trim(),
          contact: contact.trim(),
          channel: channel === 'email' ? 'email' : 'whatsapp',
          interested_species: selected,
          offered_price_per_kg: amount,
        }),
      });
      router.replace('/(manager)/buyer');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Penyimpanan gagal.');
      setUncertain(failure instanceof ApiRequestError && failure.uncertain);
    } finally {
      lock.current = false;
    }
  };
  return (
    <View className="gap-4">
      <Field
        label="Nama pembeli"
        value={name}
        onChangeText={setName}
        maxLength={120}
        editable={!save.isPending}
      />
      <SelectField
        label="Channel kontak"
        value={channel}
        onChange={setChannel}
        choices={[
          { value: 'whatsapp', label: 'WhatsApp' },
          { value: 'email', label: 'Email' },
        ]}
      />
      <Field
        label={channel === 'email' ? 'Alamat email pembeli' : 'Nomor WhatsApp pembeli'}
        value={contact}
        onChangeText={setContact}
        autoCapitalize="none"
        keyboardType={channel === 'email' ? 'email-address' : 'phone-pad'}
        maxLength={254}
        editable={!save.isPending}
      />
      <Field
        label="Harga penawaran per kg (opsional, rupiah)"
        value={price}
        onChangeText={setPrice}
        keyboardType="numeric"
        maxLength={9}
        editable={!save.isPending}
      />
      <Text className="font-semibold text-slate-700">Jenis ikan yang diminati (maksimal 100)</Text>
      <View className="flex-row flex-wrap gap-2">
        {species.map((value) => {
          const checked = selected.includes(value.id);
          return (
            <Pressable
              key={value.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              disabled={save.isPending || (!checked && selected.length >= 100)}
              onPress={() =>
                setSelected((current) =>
                  checked ? current.filter((id) => id !== value.id) : [...current, value.id],
                )
              }
              className={
                'min-h-11 max-w-full shrink justify-center rounded-xl border px-3 py-2 ' +
                (checked ? 'border-emerald-700 bg-emerald-50' : 'border-slate-200 bg-white')
              }
            >
              <Text className="text-slate-700">{value.name}</Text>
            </Pressable>
          );
        })}
        {!species.length && <Text className="text-slate-500">Belum ada master jenis ikan.</Text>}
      </View>
      {error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {error}
        </Text>
      )}
      {uncertain && (
        <>
          <Text className="text-amber-700">
            Hasil belum pasti. Periksa daftar pembeli sebelum mengulangi penyimpanan.
          </Text>
          <FeatureButton
            label="Periksa daftar pembeli"
            onPress={() => router.replace('/(manager)/buyer')}
          />
        </>
      )}
      <FeatureButton
        label={save.isPending ? 'Menyimpan…' : 'Simpan pembeli'}
        disabled={save.isPending || uncertain}
        onPress={() => {
          void submit();
        }}
      />
    </View>
  );
}
export function BuyerEditor({ item }: { item: Buyer | null }) {
  const { useSpeciesOptions } = useBuyerModule();
  const options = useSpeciesOptions();
  if (!options.data)
    return (
      <QueryFeedback
        loading={options.isPending}
        error={options.error}
        empty="Jenis ikan belum tersedia."
        retry={options.refetch}
      />
    );
  return (
    <View className="gap-3">
      {options.error && (
        <Text accessibilityRole="alert" className="text-amber-700">
          Pilihan ikan gagal diperbarui. Data sebelumnya tetap ditampilkan. {options.error.message}
        </Text>
      )}
      <BuyerForm key={item?.id ?? 'new'} item={item} species={options.data} />
    </View>
  );
}
