import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const actions = [
  {
    label: 'Laporan',
    detail: 'Ringkasan harian dan periode',
    icon: 'bar-chart-outline',
    route: '/reports',
    color: '#19715c',
    background: '#e7f3ed',
  },
  {
    label: 'Catat suhu',
    detail: 'Pembacaan manual ruang',
    icon: 'thermometer-outline',
    route: '/temperature/new',
    color: '#19715c',
    background: '#e7f3ed',
  },
  {
    label: 'Data pembeli',
    detail: 'Kontak dan minat ikan',
    icon: 'people-outline',
    route: '/(manager)/buyer',
    color: '#35728b',
    background: '#eaf3f8',
  },
  {
    label: 'Penawaran',
    detail: 'Buat dan pantau draf',
    icon: 'pricetags-outline',
    route: '/offers',
    color: '#a76b25',
    background: '#fbf2e5',
  },
  {
    label: 'Chat agen',
    detail: 'Diskusikan kondisi stok',
    icon: 'chatbubbles-outline',
    route: '/chat',
    color: '#6b65a5',
    background: '#f0edf9',
  },
  {
    label: 'Harga pasar',
    detail: 'Lihat acuan harga ikan',
    icon: 'stats-chart-outline',
    route: '/market-prices',
    color: '#35728b',
    background: '#eaf3f8',
  },
  {
    label: 'Status email',
    detail: 'Pantau antrean pengiriman',
    icon: 'mail-outline',
    route: '/email',
    color: '#a76b25',
    background: '#fbf2e5',
  },
  {
    label: 'Kelola data',
    detail: 'Pengguna, ruang, dan ikan',
    icon: 'settings-outline',
    route: '/manage',
    color: '#19715c',
    background: '#e7f3ed',
  },
  {
    label: 'Aktivitas',
    detail: 'Telusuri perubahan data',
    icon: 'list-outline',
    route: '/aktivitas',
    color: '#6b65a5',
    background: '#f0edf9',
  },
] as const;

export function DashboardActions() {
  const [expanded, setExpanded] = useState(false);
  const [panelWidth, setPanelWidth] = useState(0);
  const columns = panelWidth >= 340 ? 2 : 1;
  const visible = expanded ? actions : actions.slice(0, 4);
  return (
    <View className="gap-4" onLayout={(event) => setPanelWidth(event.nativeEvent.layout.width)}>
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <View>
          <Text accessibilityRole="header" className="text-lg font-bold text-[#193f34]">
            Akses cepat
          </Text>
          <Text className="mt-1 text-xs leading-5 text-[#748079]">
            Lanjutkan pekerjaan operasional Anda.
          </Text>
        </View>
        {
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded((value) => !value)}
            className="min-h-11 justify-center px-2"
          >
            <Text className="text-sm font-semibold text-[#19624c]">
              {expanded ? 'Ringkas menu' : 'Semua menu'} {expanded ? '↑' : '↓'}
            </Text>
          </Pressable>
        }
      </View>
      <View className="flex-row flex-wrap gap-3">
        {visible.map((action) => (
          <Pressable
            key={action.route}
            accessibilityRole="button"
            accessibilityLabel={action.label + '. ' + action.detail}
            onPress={() => router.push(action.route as Href)}
            className="flex-row items-center gap-3 rounded-2xl border border-[#e2e9e4] bg-white p-4 active:bg-[#edf5f0]"
            style={{
              flexBasis: columns === 2 ? '44%' : '100%',
              flexGrow: 1,
              flexShrink: 1,
              minWidth: 0,
            }}
          >
            <View
              className="h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: action.background }}
            >
              <Ionicons name={action.icon} size={21} color={action.color} />
            </View>
            <View className="min-w-0 flex-1 gap-1">
              <Text className="text-sm font-semibold text-[#244638]">{action.label}</Text>
              <Text className="text-xs leading-4 text-[#7c8881]">{action.detail}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
