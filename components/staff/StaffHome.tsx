import { Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NotificationBell } from '@/components/NotificationBell';
import { router } from 'expo-router';

type Props = {
  nama?: string;
  ruang?: string;
  suhu?: number;
  batasSuhu?: number;
  totalStokKg?: number;
  batchAktif?: number;
};

const GAYA_TINGGI = {
  kartu: 'mb-3 rounded-2xl border border-orange-200 bg-[#FDF0DC] p-4',
  judul: 'text-sm font-semibold text-orange-700',
  suhu: 'text-4xl font-bold text-orange-700',
  batas: 'text-xs text-orange-700',
  ikon: 'alert-outline' as const,
  warnaIkon: '#B45309',
};

const GAYA_AMAN = {
  kartu: 'mb-3 rounded-2xl border border-emerald-200 bg-[#DDF5EA] p-4',
  judul: 'text-sm font-semibold text-[#1F5C4A]',
  suhu: 'text-4xl font-bold text-[#1F5C4A]',
  batas: 'text-xs text-[#1F5C4A]',
  ikon: 'check-circle-outline' as const,
  warnaIkon: '#1F5C4A',
};

export default function StaffHome({
  nama = 'Mas Ucup',
  ruang = 'Ruang 2',
  suhu = 6.0,
  batasSuhu = 4,
  totalStokKg = 760,
  batchAktif = 5,
}: Props) {
  const tinggi = suhu > batasSuhu;
  const gaya = tinggi ? GAYA_TINGGI : GAYA_AMAN;

  const tanggal = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const suhuTeks = suhu.toLocaleString('id-ID', { minimumFractionDigits: 1 });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: '#F0F4F3' }}>
      <ScrollView
        contentContainerClassName="p-4 pb-8"
        contentContainerStyle={{ width: '100%', maxWidth: 1100, alignSelf: 'center' }}
      >
        {/* Header */}
        <View className="mb-4 flex-row flex-wrap items-start justify-between gap-3">
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180, minWidth: 0 }}>
            <Text className="text-xs text-gray-500">{tanggal}</Text>
            <Text className="text-2xl font-bold text-[#123232]">Halo, {nama}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <NotificationBell />
            <Pressable
              onPress={() => router.push('/batch/new')}
              android_ripple={{ color: '#ffffff33' }}
              className="rounded-xl bg-[#1F5C4A] px-4 py-3"
            >
              <Text className="text-xs font-semibold text-white">+ Tambah batch</Text>
            </Pressable>
          </View>
        </View>

        {/* Banner (ganti dengan Image setelah file gambar ada) */}
        <View className="mb-4 h-36 overflow-hidden rounded-2xl bg-[#C9B8A6]" />

        {/* Kartu suhu */}
        <View className={gaya.kartu}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 flex-row items-center gap-2">
              <MaterialCommunityIcons name={gaya.ikon} size={16} color={gaya.warnaIkon} />
              <Text className={gaya.judul}>
                {tinggi ? ruang + ' perlu perhatian' : ruang + ' aman'}
              </Text>
            </View>
            {tinggi ? (
              <View className="rounded-full bg-white px-2 py-0.5">
                <Text className="text-[10px] text-orange-700">Suhu tinggi</Text>
              </View>
            ) : null}
          </View>
          <View className="mt-3 flex-row items-end justify-between">
            <Text className={gaya.suhu}>{suhuTeks} °C</Text>
            <Text className={gaya.batas}>Batas {batasSuhu} °C</Text>
          </View>
        </View>

        {/* Stok dan batch */}
        <View className="flex-row flex-wrap gap-3">
          <View className="flex-1 rounded-2xl border border-emerald-200 bg-[#DDF5EA] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-[#123232]">Total stok</Text>
              <MaterialCommunityIcons name="archive-outline" size={16} color="#1F5C4A" />
            </View>
            <Text className="mt-3 text-2xl font-bold text-[#123232]">{totalStokKg} kg</Text>
          </View>
          <View className="flex-1 rounded-2xl border border-emerald-200 bg-[#DDF5EA] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-[#123232]">Batch aktif</Text>
              <MaterialCommunityIcons name="layers-outline" size={16} color="#1F5C4A" />
            </View>
            <Text className="mt-3 text-2xl font-bold text-[#123232]">{batchAktif} batch</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
