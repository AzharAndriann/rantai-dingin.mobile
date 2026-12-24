import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDashboardModule } from '@/api/dashboard';
import { useAuth } from '@/lib/auth';
import { QueryFeedback } from '@/components/QueryFeedback';
import { NotificationBell } from '@/components/NotificationBell';
import { displayDateTime } from '@/components/DetailSection';
import { MetricCard } from '@/components/dashboard/MetricCard';
import {
  RiskBatches,
  StockComposition,
  RoomOverview,
} from '@/components/dashboard/DashboardPanels';

const actions = [
  { label: 'Catat suhu', icon: 'thermometer-outline' as const, route: '/temperature/new' },
  { label: 'Kelola data', icon: 'settings-outline' as const, route: '/manage' },
  { label: 'Harga pasar', icon: 'stats-chart-outline' as const, route: '/market-prices' },
  { label: 'Penawaran', icon: 'pricetags-outline' as const, route: '/offers' },
  { label: 'Status email', icon: 'mail-outline' as const, route: '/email' },
  { label: 'Tambah batch', icon: 'add-circle-outline' as const, route: '/batch/new' },
  { label: 'Data pembeli', icon: 'people-outline' as const, route: '/(manager)/buyer' },
  { label: 'Chat agen', icon: 'chatbubbles-outline' as const, route: '/chat' },
  { label: 'Riwayat aktivitas', icon: 'list-outline' as const, route: '/aktivitas' },
];

export default function Dashboard() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const name = useAuth((state) => state.session?.user.name);
  const logout = useAuth((state) => state.logout);
  const loggingOut = useAuth((state) => state.loggingOut);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const columns: 1 | 2 | 4 = width >= 1280 ? 4 : width >= 600 ? 2 : 1;
  const split = width >= 1180;
  const { useOverview } = useDashboardModule();
  const overview = useOverview(usePathname() === '/dashboard');
  const data = overview.data;
  if (!manager) return <Redirect href="/" />;
  const counts = data?.summary.room_status_counts;
  const attention = (counts?.red ?? 0) + (counts?.yellow ?? 0);
  const stale = data?.rooms.filter((room) => room.reading_stale).length ?? 0;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f3f6f3]">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={overview.isRefetching}
            onRefresh={() => {
              void overview.refetch();
            }}
          />
        }
      >
        <View
          style={{
            width: '100%',
            maxWidth: 1440,
            alignSelf: 'center',
            padding: width < 600 ? 16 : 28,
            gap: 22,
          }}
        >
          <View className="flex-row flex-wrap items-start justify-between gap-4">
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 210, minWidth: 0 }}>
              <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-[#30765a]">
                SegarLaut / Pusat kendali
              </Text>
              <Text
                accessibilityRole="header"
                className="text-3xl font-bold tracking-tight text-[#183e32]"
              >
                Dashboard
              </Text>
              <Text className="mt-2 text-sm leading-6 text-slate-500">
                Halo, {name}. Pantau stok dan kondisi rantai dingin koperasi.
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Perbarui dashboard"
                disabled={overview.isFetching}
                onPress={() => {
                  void overview.refetch();
                }}
                className="flex-row items-center gap-2 rounded-xl border border-[#dce7df] bg-white px-3 py-3"
              >
                {overview.isFetching ? (
                  <ActivityIndicator size="small" color="#19624c" />
                ) : (
                  <Ionicons name="refresh-outline" size={18} color="#19624c" />
                )}
                <Text className="text-sm font-semibold text-[#19624c]">Perbarui</Text>
              </Pressable>
              <NotificationBell />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Keluar dari akun"
                disabled={loggingOut}
                className="rounded-xl border border-[#dce7df] bg-white p-3"
                onPress={() => {
                  setLogoutError(null);
                  void logout().catch(() =>
                    setLogoutError('Gagal membersihkan sesi. Coba keluar kembali.'),
                  );
                }}
              >
                <Ionicons name="log-out-outline" size={20} color="#64748b" />
              </Pressable>
            </View>
          </View>
          {logoutError && (
            <Text accessibilityRole="alert" className="text-sm text-red-600">
              {logoutError}
            </Text>
          )}
          {data ? (
            <>
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="time-outline" size={14} color="#64748b" />
                  <Text className="text-xs text-slate-500">
                    Diperbarui {displayDateTime(data.generated_at)}
                  </Text>
                </View>
                <Text className="text-xs text-slate-400">Pembaruan otomatis saat layar aktif</Text>
              </View>
              {overview.error && (
                <View className="rounded-xl border border-red-100 bg-red-50 p-4">
                  <Text accessibilityRole="alert" className="text-sm leading-6 text-red-700">
                    Pembaruan gagal: {overview.error.message} Data berikut berasal dari pemuatan
                    terakhir.
                  </Text>
                </View>
              )}
              <View className="flex-row flex-wrap gap-3">
                <MetricCard
                  label="Total stok"
                  value={
                    data.summary.stock_kg.toLocaleString('id-ID', { maximumFractionDigits: 1 }) +
                    ' kg'
                  }
                  description="Berat ikan dalam penyimpanan"
                  icon="fish-outline"
                  tone="green"
                  columns={columns}
                  onPress={() => router.push('/batch')}
                />
                <MetricCard
                  label="Batch aktif"
                  value={data.summary.active_batches.toLocaleString('id-ID')}
                  description="Batch berstatus dalam penyimpanan"
                  icon="layers-outline"
                  tone="blue"
                  columns={columns}
                  onPress={() => router.push('/batch')}
                />
                <MetricCard
                  label="Menunggu persetujuan"
                  value={data.summary.pending_approvals.toLocaleString('id-ID')}
                  description="Usulan yang perlu ditinjau pengelola"
                  icon="checkmark-done-outline"
                  tone="amber"
                  columns={columns}
                  onPress={() => router.push('/persetujuan')}
                />
                <MetricCard
                  label="Belum dihitung"
                  value={data.summary.unestimated_batches.toLocaleString('id-ID')}
                  description="Batch aktif tanpa estimasi umur simpan"
                  icon="time-outline"
                  tone="slate"
                  columns={columns}
                  onPress={() => router.push('/batch')}
                />
              </View>
              <View
                className={
                  'gap-3 rounded-2xl border p-5 ' +
                  (attention || stale
                    ? 'border-amber-200 bg-[#fff8e8]'
                    : 'border-[#d9e8de] bg-[#eaf3ed]')
                }
              >
                <View className="flex-row items-start gap-3">
                  <Ionicons
                    name={attention || stale ? 'alert-circle-outline' : 'shield-checkmark-outline'}
                    size={23}
                    color={attention || stale ? '#a36a14' : '#19624c'}
                  />
                  <View className="flex-1 gap-1">
                    <Text className="font-semibold text-[#183e32]">
                      {attention
                        ? attention + ' ruang perlu perhatian'
                        : stale
                          ? 'Bacaan sensor perlu diperbarui'
                          : data.rooms.length
                            ? 'Status terakhir seluruh ruang aman'
                            : 'Mulai pantau ruang pendingin'}
                    </Text>
                    <Text className="text-sm leading-6 text-slate-600">
                      {counts?.green ?? 0} aman · {counts?.yellow ?? 0} waspada · {counts?.red ?? 0}{' '}
                      bahaya.
                      {stale ? ' ' + stale + ' ruang belum memiliki bacaan terkini.' : ''}
                    </Text>
                  </View>
                </View>
                {data.summary.pending_approvals > 0 && (
                  <Pressable accessibilityRole="button" onPress={() => router.push('/persetujuan')}>
                    <Text className="text-sm font-semibold text-[#19624c]">
                      Tinjau {data.summary.pending_approvals} usulan yang menunggu →
                    </Text>
                  </Pressable>
                )}
              </View>
              <View className="flex-row flex-wrap gap-2">
                {actions.map((action) => (
                  <Pressable
                    key={action.route}
                    accessibilityRole="button"
                    onPress={() => router.push(action.route)}
                    className="min-h-12 max-w-full shrink flex-row items-center gap-2 rounded-xl border border-[#dce7df] bg-white px-4 py-3"
                  >
                    <Ionicons name={action.icon} size={18} color="#19624c" />
                    <Text className="min-w-0 shrink text-sm font-semibold text-[#19624c]">
                      {action.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View
                style={{ flexDirection: split ? 'row' : 'column', alignItems: 'stretch', gap: 20 }}
              >
                <View style={{ flex: split ? 1.55 : undefined, minWidth: 0, gap: 20 }}>
                  <RiskBatches batches={data.top_risk_batches} />
                  <StockComposition stock={data.stock_by_species} />
                </View>
                <View style={{ flex: split ? 1 : undefined, minWidth: 0 }}>
                  <RoomOverview rooms={data.rooms} />
                </View>
              </View>
              <View className="flex-row items-start gap-2 rounded-xl bg-[#eaf0ec] p-4">
                <Ionicons name="information-circle-outline" size={18} color="#64786a" />
                <Text className="flex-1 text-xs leading-5 text-slate-500">{data.note}</Text>
              </View>
            </>
          ) : (
            <QueryFeedback
              loading={overview.isPending}
              error={overview.error}
              empty="Dashboard belum tersedia."
              retry={overview.refetch}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
