import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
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
import { DashboardWelcome } from '@/components/dashboard/DashboardWelcome';
import { DashboardActions } from '@/components/dashboard/DashboardActions';
import {
  RiskBatches,
  StockComposition,
  RoomOverview,
} from '@/components/dashboard/DashboardPanels';

export default function Dashboard() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const name = useAuth((state) => state.session?.user.name) ?? 'Pengelola';
  const { width } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const contentWidth =
    measuredWidth || width - (Platform.OS === 'web' && width >= 1024 ? 216 : 0) - 32;
  const columns: 1 | 2 | 4 = contentWidth >= 1050 ? 4 : contentWidth >= 320 ? 2 : 1;
  const split = contentWidth >= 880;
  const { useOverview } = useDashboardModule();
  const overview = useOverview(usePathname() === '/dashboard');
  const data = overview.data;
  const firstName = name.trim().split(/\s+/)[0] || 'Pengelola';
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  if (!manager) return <Redirect href="/" />;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-[#f5f7f4]">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            tintColor="#19624c"
            refreshing={overview.isRefetching}
            onRefresh={() => {
              void overview.refetch();
            }}
          />
        }
      >
        <View className="w-full max-w-[1440px] self-center p-4 md:p-7">
          <View
            onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
            className="gap-6 pb-5"
          >
            <View className="flex-row flex-wrap items-center justify-between gap-4">
              <View
                style={{ flexGrow: 1, flexShrink: 1, flexBasis: 140, minWidth: 0 }}
                className="gap-2"
              >
                <Text className="text-[10px] font-semibold uppercase tracking-[2px] text-[#7b8a7d]">
                  SEGARLAUT
                </Text>
                <Text
                  accessibilityRole="header"
                  className="text-2xl font-bold tracking-tight text-[#193e32]"
                >
                  Dashboard
                </Text>
              </View>
              <View className="max-w-full flex-row flex-wrap items-center gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Perbarui dashboard"
                  accessibilityState={{ busy: overview.isFetching, disabled: overview.isFetching }}
                  disabled={overview.isFetching}
                  onPress={() => {
                    void overview.refetch();
                  }}
                  className="min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#e0e7e0] bg-white p-3 disabled:opacity-60"
                >
                  {overview.isFetching ? (
                    <ActivityIndicator size="small" color="#19624c" />
                  ) : (
                    <Ionicons name="refresh-outline" size={19} color="#557061" />
                  )}
                </Pressable>
                <View className="rounded-xl border border-[#e0e7e0] bg-white">
                  <NotificationBell />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={'Buka profil ' + name}
                  onPress={() => router.push('/profil')}
                  className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-[#e6eee5] px-3"
                >
                  <Text className="font-bold text-[#30654d]">{initials || 'P'}</Text>
                </Pressable>
              </View>
            </View>
            <DashboardWelcome name={firstName} data={data} wide={contentWidth >= 720} />
            {data ? (
              <>
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <View
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: overview.error ? '#c78c3f' : '#568b6e' }}
                    />
                    <Text className="text-xs font-medium text-[#6e8073]">
                      {overview.error
                        ? 'Menampilkan data terakhir'
                        : 'Pembaruan otomatis · 30 detik'}
                    </Text>
                  </View>
                  <Text className="text-xs leading-5 text-[#8c978f]">
                    Diperbarui {displayDateTime(data.generated_at)}
                  </Text>
                </View>
                {overview.error && (
                  <View className="flex-row items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <Ionicons name="alert-circle-outline" size={19} color="#9d7134" />
                    <Text
                      accessibilityRole="alert"
                      className="min-w-0 flex-1 text-sm leading-6 text-amber-800"
                    >
                      Pembaruan gagal: {overview.error.message} Data terakhir tetap ditampilkan.
                    </Text>
                  </View>
                )}
                <View className="flex-row flex-wrap gap-3">
                  <MetricCard
                    label="Total stok ikan"
                    value={
                      data.summary.stock_kg.toLocaleString('id-ID', { maximumFractionDigits: 1 }) +
                      ' kg'
                    }
                    description="Dalam penyimpanan"
                    icon="fish-outline"
                    tone="green"
                    columns={columns}
                    onPress={() => router.push('/batch')}
                  />
                  <MetricCard
                    label="Batch aktif"
                    value={data.summary.active_batches.toLocaleString('id-ID')}
                    description="Siap dipantau dan ditangani"
                    icon="layers-outline"
                    tone="blue"
                    columns={columns}
                    onPress={() => router.push('/batch')}
                  />
                  <MetricCard
                    label="Menunggu persetujuan"
                    value={data.summary.pending_approvals.toLocaleString('id-ID')}
                    description="Usulan untuk Anda tinjau"
                    icon="checkmark-done-outline"
                    tone="amber"
                    columns={columns}
                    onPress={() => router.push('/persetujuan')}
                  />
                  <MetricCard
                    label="Estimasi tertunda"
                    value={data.summary.unestimated_batches.toLocaleString('id-ID')}
                    description="Umur simpan belum dihitung"
                    icon="hourglass-outline"
                    tone="slate"
                    columns={columns}
                    onPress={() => router.push('/batch')}
                  />
                </View>
                {data.summary.pending_approvals > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/persetujuan')}
                    className="flex-row flex-wrap items-center gap-3 rounded-2xl border border-[#edddbb] bg-[#fcf7ec] p-4"
                  >
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#f4e8cc]">
                      <Ionicons name="clipboard-outline" size={21} color="#a5772d" />
                    </View>
                    <View
                      style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180, minWidth: 0 }}
                      className="gap-1"
                    >
                      <Text className="text-sm font-semibold text-[#6e5129]">
                        {data.summary.pending_approvals} usulan menunggu keputusan Anda
                      </Text>
                      <Text className="text-xs leading-5 text-[#9c835d]">
                        Tinjau detail usulan sebelum menyetujui tindakan.
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={18} color="#a5772d" />
                  </Pressable>
                )}
                <View
                  style={{
                    flexDirection: split ? 'row' : 'column',
                    alignItems: 'stretch',
                    gap: 20,
                  }}
                >
                  <View style={{ flex: split ? 1.35 : undefined, minWidth: 0 }}>
                    <RiskBatches batches={data.top_risk_batches} />
                  </View>
                  <View style={{ flex: split ? 1 : undefined, minWidth: 0 }}>
                    <RoomOverview rooms={data.rooms} />
                  </View>
                </View>
                <View
                  style={{
                    flexDirection: split ? 'row' : 'column',
                    alignItems: 'flex-start',
                    gap: 20,
                  }}
                >
                  <View
                    style={{
                      flex: split ? 1 : undefined,
                      width: split ? undefined : '100%',
                      minWidth: 0,
                    }}
                  >
                    <StockComposition stock={data.stock_by_species} />
                  </View>
                  <View
                    style={{
                      flex: split ? 1.35 : undefined,
                      width: split ? undefined : '100%',
                      minWidth: 0,
                    }}
                  >
                    <DashboardActions />
                  </View>
                </View>
                <View className="flex-row items-start gap-2 border-t border-[#e0e8e1] pt-4">
                  <Ionicons name="information-circle-outline" size={16} color="#86958a" />
                  <Text className="min-w-0 flex-1 text-xs leading-5 text-[#839088]">
                    {data.note}
                  </Text>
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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
