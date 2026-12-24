import { Text, View } from 'react-native';
import { useSpeciesAdminModule } from '@/api/species-admin';
import type { Species, SpeciesPayload } from '@/api/species-admin/types';
import { ResourceManager, type EditorField } from '@/components/ResourceManager';
import { rupiah } from '@/lib/format';
const fields: EditorField[] = [
  { key: 'name', label: 'Nama jenis ikan', maxLength: 120 },
  { key: 'base_shelf_life_hours', label: 'Umur simpan dasar (jam)', kind: 'number' },
  { key: 'max_safe_temp_c', label: 'Batas suhu aman (°C)', kind: 'number' },
  { key: 'acceleration_per_deg_c', label: 'Percepatan kerusakan per °C', kind: 'number' },
  {
    key: 'reference_price_per_kg',
    label: 'Harga referensi per kg (rupiah, tanpa pemisah ribuan)',
    kind: 'number',
  },
];
const initial = (item: Species | null) => ({
  name: item?.name ?? '',
  base_shelf_life_hours: String(item?.base_shelf_life_hours ?? ''),
  max_safe_temp_c: String(item?.max_safe_temp_c ?? 4),
  acceleration_per_deg_c: String(item?.acceleration_per_deg_c ?? 0.5),
  reference_price_per_kg: String(item?.reference_price_per_kg ?? 0),
});
function parse(values: Record<string, string>): SpeciesPayload {
  const name = values.name?.trim() ?? '';
  const number = (key: string) => {
    const text = values[key]?.trim();
    const value = Number(text?.replace(',', '.'));
    if (!text || !Number.isFinite(value))
      throw new Error('Isi semua parameter dengan angka yang valid.');
    return value;
  };
  const base = number('base_shelf_life_hours');
  const max = number('max_safe_temp_c');
  const acceleration = number('acceleration_per_deg_c');
  const reference = number('reference_price_per_kg');
  if (
    !name ||
    base <= 0 ||
    max < -60 ||
    max > 80 ||
    acceleration < 0 ||
    !Number.isSafeInteger(reference) ||
    reference < 0 ||
    reference > 2147483647
  )
    throw new Error(
      'Umur simpan harus positif; suhu -60–80 °C; percepatan tidak negatif; harga referensi bilangan bulat Rp0–2.147.483.647.',
    );
  return {
    name,
    base_shelf_life_hours: base,
    max_safe_temp_c: max,
    acceleration_per_deg_c: acceleration,
    reference_price_per_kg: reference,
  };
}
export default function SpeciesPage() {
  const module = useSpeciesAdminModule();
  return (
    <ResourceManager
      title="Kelola jenis ikan"
      subtitle="Master jenis ikan digunakan bersama antarkoperasi. Perubahan parameter dapat mengosongkan estimasi batch aktif agar dihitung ulang."
      module={module}
      fields={fields}
      initialValues={initial}
      parse={parse}
      removeDescription="Hapus jenis ikan yang belum digunakan. Jenis ikan yang terkait batch atau minat pembeli tidak dapat dihapus."
      renderRow={(item) => (
        <View className="gap-2">
          <Text className="text-lg font-bold text-slate-900">{item.name}</Text>
          <Text className="text-slate-600">
            Umur simpan dasar {item.base_shelf_life_hours} jam · batas {item.max_safe_temp_c} °C
          </Text>
          <Text className="text-slate-600">Percepatan {item.acceleration_per_deg_c} per °C</Text>
          <Text className="font-semibold text-[#19624c]">
            Referensi {rupiah(item.reference_price_per_kg)}/kg (bukan harga pasar)
          </Text>
        </View>
      )}
    />
  );
}
