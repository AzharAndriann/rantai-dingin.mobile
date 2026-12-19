import { Text, View } from 'react-native';
import { cn } from '@/lib/cn';
import type { Batch } from '@/lib/types';
import { BatchPhoto } from './BatchPhoto';

const confidenceLabels = { HIGH: 'Tinggi', MEDIUM: 'Sedang', LOW: 'Rendah' };

export function BatchCard({ batch }: { batch: Batch }) {
  const urgent = batch.remaining_hours !== null && batch.remaining_hours <= 12;
  return (
    <View className="mb-3 rounded-2xl border border-slate-200 bg-white p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-lg font-semibold text-slate-900">{batch.code}</Text>
        {batch.priority_rank !== null && (
          <Text className="rounded-lg bg-sky-50 px-2 py-1 text-xs font-semibold text-sky-700">
            Prioritas #{batch.priority_rank}
          </Text>
        )}
      </View>
      <Text className="mt-1 text-slate-500">
        {batch.species.name} · {batch.room.name}
      </Text>
      <View className="mt-4 flex-row gap-6">
        <View>
          <Text className="text-xs text-slate-500">Berat</Text>
          <Text className="mt-1 text-xl font-bold text-slate-800">
            {batch.weight_kg.toLocaleString('id-ID')} kg
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs text-slate-500">Estimasi sisa umur simpan</Text>
          <Text
            className={cn('mt-1 text-xl font-bold', urgent ? 'text-red-600' : 'text-slate-800')}
          >
            {batch.remaining_hours === null
              ? 'Belum dihitung'
              : `${Math.max(0, batch.remaining_hours).toFixed(1)} jam`}
          </Text>
        </View>
      </View>
      <Text className="mt-4 text-xs text-slate-500">
        Keyakinan estimasi: {confidenceLabels[batch.confidence]} · Nelayan: {batch.fisherman_name}
      </Text>
      {batch.photo_url && <BatchPhoto id={batch.id} />}
    </View>
  );
}
