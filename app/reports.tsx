import { useState } from 'react';
import { Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useReport } from '@/api/report';
import { REPORT_METRICS, type ReportSummary } from '@/api/report/types';
import { useDashboardModule } from '@/api/dashboard';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton } from '@/components/FeatureControls';
import { ReportPeriodFilter } from '@/components/ReportPeriodFilter';
import { QueryFeedback } from '@/components/QueryFeedback';
import { useAuth } from '@/lib/auth';
import { reportToday, type ReportPeriod } from '@/lib/report-period';
import { rupiah } from '@/lib/format';

function Metrics({ summary }: { summary: ReportSummary }) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {REPORT_METRICS.map(({ key, label, unit }) => {
        const value = summary[key];
        return (
          <View
            key={key}
            className="min-w-0 grow basis-40 gap-2 rounded-2xl border border-slate-100 bg-white p-4"
          >
            <Text className="text-sm text-slate-500">{label}</Text>
            <Text className="text-xl font-bold text-[#183e32]">
              {value === null
                ? 'Belum tersedia'
                : unit === 'rupiah'
                  ? rupiah(value)
                  : `${value.toLocaleString('id-ID')} ${unit}`}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function Reports() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const [period, setPeriod] = useState<ReportPeriod | null>(null);
  const query = useReport(period);
  const { useOverview } = useDashboardModule();
  const dashboard = useOverview(!query.data?.timezone);
  const timezone = query.data?.timezone ?? dashboard.data?.timezone;
  let today = '';
  if (timezone) {
    try {
      today = reportToday(timezone);
    } catch {
      /* Do not substitute the device timezone. */
    }
  }
  const data = query.data;
  const label =
    period?.mode === 'period'
      ? `${period.start} sampai ${period.end}`
      : (period?.date ?? data?.rows[0]?.date ?? 'Harian (tanggal ditentukan server)');
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      title="Laporan koperasi"
      subtitle="Stok masuk, penjualan, pendapatan, stok dibuang, dan kejadian suhu."
      backTo="/dashboard"
    >
      {(period || timezone || (!query.isPending && !dashboard.isPending)) && (
        <ReportPeriodFilter
          initialPeriod={period}
          initialDate={data?.rows[0]?.date ?? today}
          timezone={timezone ?? 'Belum tersedia dari server'}
          loading={query.isFetching}
          onApply={setPeriod}
        />
      )}
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <View className="min-w-0 shrink gap-1">
          <Text accessibilityRole="header" className="text-lg font-semibold text-[#183e32]">
            {label}
          </Text>
          {timezone && (
            <Text className="text-xs text-slate-500">Tanggal mengikuti zona waktu {timezone}.</Text>
          )}
        </View>
        <FeatureButton
          label={query.isFetching ? 'Memuat laporan...' : 'Muat ulang'}
          disabled={query.isFetching}
          onPress={() => {
            void query.refetch();
          }}
        />
      </View>
      {data ? (
        <>
          {query.error && (
            <Text accessibilityRole="alert" className="text-red-600">
              Pembaruan gagal: {query.error.message}
            </Text>
          )}
          {data.hasMore && (
            <Text accessibilityRole="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">
              Data laporan terpotong. Angka yang ditampilkan belum mencakup seluruh periode. Pilih
              periode yang lebih singkat.
            </Text>
          )}
          {data.empty && !data.hasMore && (
            <Text className="rounded-xl bg-white p-4 text-slate-600">
              Tidak ada aktivitas yang tercatat untuk tanggal atau periode ini.
            </Text>
          )}
          <Metrics summary={data.summary} />
          {Object.values(data.summary).some((value) => value === null) && (
            <Text className="text-sm text-slate-500">
              Sebagian angka belum tersedia dalam respons laporan.
            </Text>
          )}
          {data.note && <Text className="text-sm text-slate-600">{data.note}</Text>}
          {period?.mode === 'period' && data.rows.length > 0 && (
            <View className="gap-3">
              <Text accessibilityRole="header" className="text-lg font-semibold text-[#183e32]">
                Rincian laporan
              </Text>
              {data.rows.map((row, index) => (
                <View
                  key={`${row.date}-${index}`}
                  className="gap-3 rounded-2xl border border-slate-200 p-3"
                >
                  <Text className="font-semibold text-slate-700">
                    {row.date ?? 'Tanggal tidak tersedia'}
                  </Text>
                  <Metrics summary={row.summary} />
                </View>
              ))}
            </View>
          )}
        </>
      ) : (
        <QueryFeedback
          loading={query.isPending}
          error={query.error}
          empty="Laporan belum tersedia."
          retry={query.refetch}
        />
      )}
    </FeaturePage>
  );
}
