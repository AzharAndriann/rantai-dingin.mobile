import { Text, TouchableOpacity, View } from 'react-native';
import { cn } from '@/lib/cn';
import { BatchPhoto } from './BatchPhoto';
import { BATCH_STATUS_LABELS, type Batch } from '@/api/batch/types';
import { displayDateTime } from './DetailSection';
import { Ionicons } from '@expo/vector-icons';

const confidenceLabels = { HIGH: 'Tinggi', MEDIUM: 'Sedang', LOW: 'Rendah' };

interface BatchCardProps {
  batch: Batch;
  onDetail: (batch: Batch) => void;
}

export function BatchCard({ batch, onDetail }: BatchCardProps) {
  const active = batch.status === 'IN_STORAGE';
  const urgent = active && batch.remaining_hours !== null && batch.remaining_hours <= 12;
  return (
    <View
      className={cn(
        'mb-4 rounded-3xl border bg-white p-4',
        urgent ? 'border-red-200' : 'border-slate-200',
      )}
    >
      <View className="flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-sky-50">
          <Ionicons name="fish-outline" size={24} color="#0284C7" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-lg font-bold text-slate-900">{batch.code}</Text>
          <Text className="text-sm text-slate-500">
            {batch.species.name} · {batch.room.name}
          </Text>
        </View>
      </View>

      <View className="mt-3 flex-row flex-wrap gap-2">
        <Text
          className={cn(
            'rounded-full px-3 py-1 text-xs font-semibold',
            active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700',
          )}
        >
          {BATCH_STATUS_LABELS[batch.status]}
        </Text>
        {active && batch.priority_rank !== null && (
          <Text className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
            Prioritas #{batch.priority_rank}
          </Text>
        )}
      </View>

      <View className="mt-4 flex-row flex-wrap gap-3">
        <View className="min-w-0 max-w-full shrink rounded-2xl bg-slate-50 p-3">
          <Text className="text-xs text-slate-500">Berat</Text>
          <Text className="mt-1 text-xl font-bold text-slate-800">
            {batch.weight_kg.toLocaleString('id-ID')} kg
          </Text>
        </View>
        <View
          className={cn('rounded-2xl p-3', urgent ? 'bg-red-50' : 'bg-slate-50')}
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0 }}
        >
          <Text className={cn('text-xs', urgent ? 'text-red-600' : 'text-slate-500')}>
            Estimasi sisa umur simpan
          </Text>
          <Text
            className={cn('mt-1 text-xl font-bold', urgent ? 'text-red-600' : 'text-slate-800')}
          >
            {!active
              ? 'Batch tidak aktif'
              : batch.remaining_hours === null
                ? 'Belum dihitung'
                : `${Math.max(0, batch.remaining_hours).toFixed(1)} jam`}
          </Text>
        </View>
      </View>

      <View className="mt-4 gap-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="time-outline" size={15} color="#64748B" />
          <Text className="flex-1 text-xs text-slate-500">
            Diterima: {displayDateTime(batch.received_at)}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Ionicons name="person-outline" size={15} color="#64748B" />
          <Text className="flex-1 text-xs text-slate-500">
            Keyakinan estimasi: {confidenceLabels[batch.confidence]} · Nelayan:{' '}
            {batch.fisherman_name}
          </Text>
        </View>
      </View>

      {batch.photo_url && <BatchPhoto id={batch.id} />}

      <TouchableOpacity
        onPress={() => onDetail(batch)}
        accessibilityRole="button"
        className="mt-4 min-h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-sky-50 px-3 py-3"
      >
        <Ionicons name="eye-outline" size={18} color="#0369A1" />
        <Text className="text-sm font-bold text-sky-700">Lihat detail</Text>
      </TouchableOpacity>
    </View>
  );
}
