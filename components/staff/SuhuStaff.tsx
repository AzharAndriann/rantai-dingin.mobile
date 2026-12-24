import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { useProfile } from '@/hooks/useApi';
import { NotificationBell } from '@/components/NotificationBell';

const BATAS = 4;
const TINGGI_GRAFIK = 200;

type Ruang = { nama: string; suhu: number };
type Log = {
  waktu: string;
  ruang: string;
  suhu: number;
  sumber: string;
  status: 'Normal' | 'Suhu tinggi';
  catatan: string;
};

const DAFTAR_RUANG: Ruang[] = [
  { nama: 'Ruang 1', suhu: 2.1 },
  { nama: 'Ruang 2', suhu: 6.0 },
  { nama: 'Ruang 3', suhu: 3.4 },
];

const WARNA_SERI = ['#1F5C4A', '#B45309', '#3F5753'];

const RENTANG = ['6 jam', '24 jam', '7 hari'] as const;
type Rentang = (typeof RENTANG)[number];

const GRAFIK: Record<Rentang, { label: string[]; nilai: number[][] }> = {
  '6 jam': {
    label: ['10:00', '11:30', '13:00', '14:30', 'Sekarang'],
    nilai: [
      [2.0, 2.0, 2.1, 2.1, 2.1],
      [4.0, 4.3, 5.2, 5.8, 6.0],
      [3.3, 3.3, 3.4, 3.4, 3.4],
    ],
  },
  '24 jam': {
    label: ['14:00', '20:00', '02:00', '08:00', 'Sekarang'],
    nilai: [
      [2.0, 2.0, 2.0, 2.1, 2.1],
      [2.6, 3.0, 4.0, 5.8, 6.0],
      [3.2, 3.3, 3.3, 3.4, 3.4],
    ],
  },
  '7 hari': {
    label: ['Sen', 'Sel', 'Rab', 'Kam', 'Sekarang'],
    nilai: [
      [2.2, 2.0, 2.1, 2.0, 2.1],
      [2.8, 3.1, 3.0, 3.6, 6.0],
      [3.1, 3.3, 3.2, 3.4, 3.4],
    ],
  },
};

const DAFTAR_LOG: Log[] = [
  {
    waktu: '13:45 WIB',
    ruang: 'Ruang 2',
    suhu: 6.0,
    sumber: 'Sensor otomatis',
    status: 'Suhu tinggi',
    catatan: 'Pintu ruang terbuka lebih dari 5 menit',
  },
  {
    waktu: '13:30 WIB',
    ruang: 'Ruang 1',
    suhu: 2.1,
    sumber: 'Sensor otomatis',
    status: 'Normal',
    catatan: 'Sirkulasi pendingin stabil',
  },
  {
    waktu: '12:00 WIB',
    ruang: 'Ruang 2',
    suhu: 4.3,
    sumber: 'Manual',
    status: 'Suhu tinggi',
    catatan: 'Pengecekan pasca bongkar muat tongkol',
  },
  {
    waktu: '11:00 WIB',
    ruang: 'Ruang 3',
    suhu: 3.4,
    sumber: 'Sensor otomatis',
    status: 'Normal',
    catatan: 'Kondisi segel pintu baik',
  },
];

const fmt = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 1 });

const GAYA_RUANG = {
  tinggi: {
    kartu: 'mb-3 rounded-2xl border border-orange-200 bg-[#FDF0DC] p-4',
    suhu: 'text-3xl font-bold text-orange-700',
    badge: 'rounded-full bg-white px-2 py-0.5',
    teksBadge: 'text-[10px] text-orange-700',
    teksBatas: 'text-xs text-orange-700',
    ikon: 'alert-outline' as const,
    warnaIkon: '#B45309',
    label: 'Suhu tinggi',
  },
  aman: {
    kartu: 'mb-3 rounded-2xl border border-gray-200 bg-white p-4',
    suhu: 'text-3xl font-bold text-[#123232]',
    badge: 'rounded-full bg-[#DDF5EA] px-2 py-0.5',
    teksBadge: 'text-[10px] text-[#1F5C4A]',
    teksBatas: 'text-xs text-gray-500',
    ikon: 'snowflake' as const,
    warnaIkon: '#1F5C4A',
    label: 'Aman',
  },
};

function KartuRuang({ ruang }: { ruang: Ruang }) {
  const g = ruang.suhu > BATAS ? GAYA_RUANG.tinggi : GAYA_RUANG.aman;
  return (
    <View className={g.kartu}>
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <MaterialCommunityIcons name={g.ikon} size={16} color={g.warnaIkon} />
          <Text className="text-sm font-semibold text-[#123232]">{ruang.nama}</Text>
        </View>
        <View className={g.badge}>
          <Text className={g.teksBadge}>{g.label}</Text>
        </View>
      </View>
      <View className="mt-3 flex-row items-end justify-between">
        <Text className={g.suhu}>{fmt(ruang.suhu)} °C</Text>
        <Text className={g.teksBatas}>Batas {BATAS} °C</Text>
      </View>
    </View>
  );
}

function GrafikTren({ rentang }: { rentang: Rentang }) {
  const [lebar, setLebar] = useState(0);
  const { label, nilai } = GRAFIK[rentang];

  const kiri = 28;
  const kanan = 14;
  const atas = 12;
  const bawah = 26;
  const yMax = 8;
  const areaW = Math.max(lebar - kiri - kanan, 1);
  const areaH = TINGGI_GRAFIK - atas - bawah;

  const px = (i: number) => kiri + (areaW * i) / (label.length - 1);
  const py = (v: number) => atas + areaH - (areaH * v) / yMax;

  return (
    <View
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w !== lebar) setLebar(w);
      }}
    >
      {lebar > 0 ? (
        <Svg width={lebar} height={TINGGI_GRAFIK}>
          {[0, 2, 4, 6, 8].map((v) => (
            <Line
              key={v}
              x1={kiri}
              x2={kiri + areaW}
              y1={py(v)}
              y2={py(v)}
              stroke="#E5E7EB"
              strokeWidth={1}
            />
          ))}
          {[0, 2, 4, 6, 8].map((v) => (
            <SvgText
              key={'t' + v}
              x={kiri - 6}
              y={py(v) + 3}
              fontSize={9}
              fill="#6B7280"
              textAnchor="end"
            >
              {v + ' °C'}
            </SvgText>
          ))}
          <Line
            x1={kiri}
            x2={kiri + areaW}
            y1={py(BATAS)}
            y2={py(BATAS)}
            stroke="#B45309"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          {nilai.map((seri, s) => (
            <Polyline
              key={'p' + s}
              points={seri.map((v, i) => px(i) + ',' + py(v)).join(' ')}
              fill="none"
              stroke={WARNA_SERI[s]}
              strokeWidth={2}
            />
          ))}
          {nilai.map((seri, s) => {
            const terakhir = seri[seri.length - 1] ?? 0;
            return (
              <Circle
                key={'c' + s}
                cx={px(seri.length - 1)}
                cy={py(terakhir)}
                r={3.5}
                fill={WARNA_SERI[s]}
              />
            );
          })}
          {label.map((l, i) => (
            <SvgText
              key={'l' + i}
              x={px(i)}
              y={TINGGI_GRAFIK - 8}
              fontSize={9}
              fill="#6B7280"
              textAnchor={i === 0 ? 'start' : i === label.length - 1 ? 'end' : 'middle'}
            >
              {l}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const GAYA_BADGE_LOG = {
  Normal: { kotak: 'rounded-full bg-[#DDF5EA] px-2 py-0.5', teks: 'text-[10px] text-[#1F5C4A]' },
  'Suhu tinggi': {
    kotak: 'rounded-full bg-[#FDF0DC] px-2 py-0.5',
    teks: 'text-[10px] text-orange-700',
  },
};

export default function SuhuStaff() {
  const [rentang, setRentang] = useState<Rentang>('24 jam');
  const { data: profil } = useProfile();
  const petugas = profil?.name ?? 'Staf';

  const tanggal = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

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
            <Text className="text-2xl font-bold text-[#123232]">Monitoring Suhu</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <NotificationBell />
            <Pressable
              onPress={() => {
                router.push('/temperature/new');
              }}
              android_ripple={{ color: '#ffffff33' }}
              className="rounded-xl bg-[#1F5C4A] px-4 py-3"
            >
              <Text className="text-xs font-semibold text-white">Catat suhu manual</Text>
            </Pressable>
          </View>
        </View>

        {/* Kartu per ruang */}
        {DAFTAR_RUANG.map((r) => (
          <KartuRuang key={r.nama} ruang={r} />
        ))}

        {/* Tren suhu */}
        <View className="mb-4 rounded-2xl border border-gray-200 bg-white p-4">
          <Text className="text-base font-bold text-[#123232]">Tren suhu {rentang}</Text>
          <Text className="mb-3 text-xs text-gray-500">
            Perbandingan suhu per ruang terhadap ambang aman {fmt(BATAS)} °C
          </Text>

          <View className="mb-3 flex-row flex-wrap gap-2">
            {RENTANG.map((r) => (
              <Pressable
                key={r}
                onPress={() => setRentang(r)}
                className={
                  rentang === r
                    ? 'rounded-lg bg-[#1F5C4A] px-3 py-1.5'
                    : 'rounded-lg bg-gray-100 px-3 py-1.5'
                }
              >
                <Text className={rentang === r ? 'text-xs text-white' : 'text-xs text-gray-600'}>
                  {r}
                </Text>
              </Pressable>
            ))}
          </View>

          <GrafikTren rentang={rentang} />

          <View className="mt-3 flex-row flex-wrap gap-4">
            {DAFTAR_RUANG.map((r, i) => (
              <View key={r.nama} className="flex-row items-center gap-1.5">
                <View style={{ width: 10, height: 3, backgroundColor: WARNA_SERI[i] }} />
                <Text className="text-[11px] text-gray-600">{r.nama}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Log pembacaan */}
        <View className="rounded-2xl border border-gray-200 bg-white p-4">
          <Text className="text-base font-bold text-[#123232]">Log pembacaan terbaru</Text>
          <Text className="mb-3 text-xs text-gray-500">
            Rekaman otomatis sensor IoT dan pencatatan manual staf
          </Text>

          {DAFTAR_LOG.map((l, i) => {
            const gaya = GAYA_BADGE_LOG[l.status];
            const warnaSuhu =
              l.suhu > BATAS
                ? 'text-sm font-bold text-orange-700'
                : 'text-sm font-bold text-[#123232]';
            return (
              <View key={i} className="border-t border-gray-100 py-3">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <Text className="text-sm font-semibold text-[#123232]">
                    {l.ruang} · {l.waktu}
                  </Text>
                  <Text className={warnaSuhu}>{fmt(l.suhu)} °C</Text>
                </View>
                <View className="mt-1 flex-row items-center justify-between">
                  <Text className="text-xs text-gray-500">
                    {l.sumber === 'Manual' ? 'Manual (' + petugas + ')' : l.sumber}
                  </Text>
                  <View className={gaya.kotak}>
                    <Text className={gaya.teks}>{l.status}</Text>
                  </View>
                </View>
                <Text className="mt-1 text-xs text-gray-600">{l.catatan}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
