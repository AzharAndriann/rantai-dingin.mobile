import { useRef, useState } from 'react';
import { Redirect, router } from 'expo-router';
import { Text, View } from 'react-native';
import { useOfferModule } from '@/api/offer';
import { ApiRequestError } from '@/api/request';
import { useAuth } from '@/lib/auth';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton, Field, SelectField } from '@/components/FeatureControls';
import { QueryFeedback } from '@/components/QueryFeedback';
export default function NewOffer() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const { useOptions, useSave } = useOfferModule();
  const options = useOptions();
  const save = useSave();
  const [batch, setBatch] = useState('');
  const [buyer, setBuyer] = useState('');
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const submit = async () => {
    if (lock.current || uncertain) return;
    const amount = Number(price);
    if (
      !options.data?.batches.some((item) => item.id === batch && item.status === 'IN_STORAGE') ||
      !options.data?.buyers.some((item) => item.id === buyer) ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      amount > 100000000 ||
      !message.trim()
    ) {
      setError('Pilih batch dan pembeli, isi harga bulat Rp1–100.000.000/kg serta pesan.');
      return;
    }
    lock.current = true;
    setError(null);
    try {
      const item = await save.mutateAsync({
        values: { batch_id: batch, buyer_id: buyer, price_per_kg: amount, message: message.trim() },
      });
      router.replace('/offers/' + encodeURIComponent(item.id));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Draf gagal disimpan.');
      setUncertain(failure instanceof ApiRequestError && failure.uncertain);
    } finally {
      lock.current = false;
    }
  };
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      backTo="/offers"
      title="Buat draf penawaran"
      subtitle="Draf tidak langsung mengirim email. Pengiriman tetap memerlukan persetujuan."
    >
      {!options.data ? (
        <QueryFeedback
          loading={options.isPending}
          error={options.error}
          empty="Pilihan belum tersedia."
          retry={options.refetch}
        />
      ) : (
        <View className="gap-4">
          {(!options.data.batches.length || !options.data.buyers.length) && (
            <Text className="text-amber-700">
              Siapkan minimal satu batch aktif dan satu pembeli sebelum membuat penawaran.
            </Text>
          )}
          {options.error && (
            <Text accessibilityRole="alert" className="text-red-600">
              Pilihan gagal diperbarui: {options.error.message}
            </Text>
          )}
          <SelectField
            label="Batch aktif"
            value={batch}
            onChange={setBatch}
            choices={[
              { value: '', label: 'Pilih batch' },
              ...options.data.batches.map((item) => ({
                value: item.id,
                label: item.code + ' · ' + item.species.name + ' · ' + item.weight_kg + ' kg',
              })),
            ]}
          />
          <SelectField
            label="Pembeli"
            value={buyer}
            onChange={setBuyer}
            choices={[
              { value: '', label: 'Pilih pembeli' },
              ...options.data.buyers.map((item) => ({
                value: item.id,
                label: item.name + ' · ' + item.channel,
              })),
            ]}
          />
          <Field
            label="Harga per kg (rupiah)"
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            maxLength={9}
          />
          <Field
            label="Pesan penawaran"
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={4000}
          />
          <Text className="text-sm leading-6 text-slate-500">
            Pengiriman email hanya tersedia untuk pembeli dengan channel email dan kontak email yang
            valid.
          </Text>
          {error && (
            <Text accessibilityRole="alert" className="text-red-600">
              {error}
            </Text>
          )}
          {uncertain && (
            <>
              <Text className="text-amber-700">
                Hasil penyimpanan belum pasti. Periksa daftar penawaran sebelum membuat draf lagi.
              </Text>
              <FeatureButton
                label="Periksa daftar penawaran"
                onPress={() => router.replace('/offers')}
              />
            </>
          )}
          <FeatureButton
            label={save.isPending ? 'Menyimpan…' : 'Simpan draf'}
            disabled={
              save.isPending ||
              uncertain ||
              !options.data.batches.length ||
              !options.data.buyers.length
            }
            onPress={() => {
              void submit();
            }}
          />
        </View>
      )}
    </FeaturePage>
  );
}
