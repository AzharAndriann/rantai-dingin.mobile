import { useState } from 'react';
import { Text, View } from 'react-native';
import { FeatureButton, SelectField } from './FeatureControls';
import { ReportDatePicker } from './ReportDatePicker';
import { validateReportPeriod, type ReportPeriod } from '@/lib/report-period';

export function ReportPeriodFilter({
  initialDate,
  initialPeriod,
  timezone,
  loading = false,
  onApply,
}: {
  initialDate: string;
  initialPeriod?: ReportPeriod | null;
  timezone: string;
  loading?: boolean;
  onApply: (period: ReportPeriod) => void;
}) {
  const [mode, setMode] = useState<'daily' | 'period'>(initialPeriod?.mode ?? 'daily');
  const [start, setStart] = useState(
    initialPeriod?.mode === 'period' ? initialPeriod.start : (initialPeriod?.date ?? initialDate),
  );
  const [end, setEnd] = useState(
    initialPeriod?.mode === 'period' ? initialPeriod.end : initialDate,
  );
  const [error, setError] = useState('');
  const fallbackDate = initialDate || new Date().toISOString().slice(0, 10);
  return (
    <View className="gap-3 rounded-2xl bg-white p-4">
      <Text className="text-sm text-slate-600">Zona waktu laporan: {timezone}</Text>
      <SelectField
        label="Jenis laporan"
        value={mode}
        choices={[
          { label: 'Harian', value: 'daily' },
          { label: 'Periode', value: 'period' },
        ]}
        onChange={(value) => {
          setMode(value as typeof mode);
          setError('');
        }}
      />
      <ReportDatePicker
        label={mode === 'daily' ? 'Tanggal' : 'Tanggal mulai'}
        value={start}
        fallbackDate={fallbackDate}
        onChange={(value) => {
          setStart(value);
          setError('');
        }}
      />
      {mode === 'period' && (
        <ReportDatePicker
          label="Tanggal selesai"
          value={end}
          fallbackDate={fallbackDate}
          onChange={(value) => {
            setEnd(value);
            setError('');
          }}
        />
      )}
      {error ? (
        <Text accessibilityRole="alert" className="text-red-600">
          {error}
        </Text>
      ) : null}
      <FeatureButton
        label={loading ? 'Memuat laporan...' : 'Tampilkan laporan'}
        disabled={loading}
        onPress={() => {
          try {
            const period = validateReportPeriod(
              mode === 'daily' ? { mode, date: start } : { mode, start, end },
            );
            setError('');
            onApply(period);
          } catch (cause) {
            setError((cause as Error).message);
          }
        }}
      />
    </View>
  );
}
