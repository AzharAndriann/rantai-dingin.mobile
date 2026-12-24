import { Text, View } from 'react-native';
import { useRoomAdminModule } from '@/api/room-admin';
import type { ManagedRoom, RoomPayload } from '@/api/room-admin/types';
import { ResourceManager, type EditorField } from '@/components/ResourceManager';
const fields: EditorField[] = [
  { key: 'name', label: 'Nama ruang', maxLength: 120 },
  { key: 'ideal_temp_c', label: 'Suhu ideal (°C)', kind: 'number' },
  { key: 'max_temp_c', label: 'Batas suhu maksimum (°C)', kind: 'number' },
];
const initial = (item: ManagedRoom | null) => ({
  name: item?.name ?? '',
  ideal_temp_c: String(item?.ideal_temp_c ?? 0),
  max_temp_c: String(item?.max_temp_c ?? 4),
});
function parse(values: Record<string, string>): RoomPayload {
  const name = values.name?.trim() ?? '';
  const ideal = Number(values.ideal_temp_c?.replace(',', '.'));
  const max = Number(values.max_temp_c?.replace(',', '.'));
  if (
    !name ||
    !values.ideal_temp_c?.trim() ||
    !values.max_temp_c?.trim() ||
    !Number.isFinite(ideal) ||
    !Number.isFinite(max) ||
    ideal < -60 ||
    ideal > 20 ||
    max < -60 ||
    max > 80
  )
    throw new Error('Isi nama, suhu ideal -60 sampai 20 °C, dan batas maksimum -60 sampai 80 °C.');
  if (ideal > max) throw new Error('Suhu ideal tidak boleh melebihi batas maksimum.');
  return { name, ideal_temp_c: ideal, max_temp_c: max };
}
export default function Rooms() {
  const module = useRoomAdminModule();
  return (
    <ResourceManager
      title="Kelola ruang pendingin"
      subtitle="Atur nama dan batas suhu. Perubahan batas dapat memperbarui status berdasarkan bacaan terakhir."
      module={module}
      fields={fields}
      initialValues={initial}
      parse={parse}
      removeDescription="Hapus ruang yang belum memiliki batch atau riwayat bacaan. Ruang dengan data terkait akan ditolak backend."
      renderRow={(item) => (
        <View className="gap-2">
          <Text className="text-lg font-bold text-slate-900">{item.name}</Text>
          <Text className="text-slate-600">
            Ideal {item.ideal_temp_c} °C · maksimum {item.max_temp_c} °C
          </Text>
          <Text className="font-semibold text-[#19624c]">Status terakhir: {item.status}</Text>
        </View>
      )}
    />
  );
}
