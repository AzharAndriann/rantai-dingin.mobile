import { Alert, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Buyer } from '@/api/buyer/types';

interface BuyerCardProps {
  buyer: Buyer;
  onUpdate: (buyer: Buyer) => void;
  onDelete: (buyer: Buyer) => void;
}

export function BuyerCard({
  buyer,
  onUpdate,
  onDelete,
}: BuyerCardProps) {
  const handleDelete = () => {
    Alert.alert(
      'Hapus Buyer',
      `Apakah kamu yakin ingin menghapus ${buyer.name}?`,
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => onDelete(buyer),
        },
      ]
    );
  };

  return (
    <View className="mb-3 rounded-2xl border border-slate-200 bg-white p-4">
      {/* Header */}
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-lg font-semibold text-slate-900">
          {buyer.name}
        </Text>

        <View className="rounded-lg bg-sky-50 px-2 py-1">
          <Text className="text-xs font-semibold text-sky-700">
            {buyer.channel}
          </Text>
        </View>
      </View>

      {/* Contact */}
      <View className="mt-2 flex-row items-center gap-2">
        <Ionicons name="call-outline" size={16} color="#64748b" />
        <Text className="text-slate-500">
          {buyer.contact}
        </Text>
      </View>

      {/* Offered Price */}
      <View className="mt-4">
        <Text className="text-xs text-slate-500">
          Harga penawaran
        </Text>

        <Text className="mt-1 text-xl font-bold text-sky-700">
          Rp{buyer.offered_price_per_kg.toLocaleString('id-ID')} /kg
        </Text>
      </View>

      {/* Interested Species */}
      <View className="mt-4">
        <Text className="mb-2 text-xs text-slate-500">
          Jenis ikan yang diminati
        </Text>

        <View className="flex-row flex-wrap gap-2">
          {buyer.interested_species.length > 0 ? (
            buyer.interested_species.map((species, index) => (
              <View
                key={`${species}-${index}`}
                className="rounded-lg bg-slate-100 px-3 py-1"
              >
                <Text className="text-xs font-medium text-slate-700">
                  {species}
                </Text>
              </View>
            ))
          ) : (
            <Text className="text-sm text-slate-400">
              Belum ada
            </Text>
          )}
        </View>
      </View>

      {/* Quick Actions */}
      <View className="mt-4 flex-row justify-end gap-2 border-t border-slate-100 pt-3">
        <TouchableOpacity
          onPress={() => onUpdate(buyer)}
          className="flex-row items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2"
        >
          <Ionicons
            name="create-outline"
            size={16}
            color="#d97706"
          />
          <Text className="text-sm font-medium text-amber-700">
            Edit
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleDelete}
          className="flex-row items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2"
        >
          <Ionicons
            name="trash-outline"
            size={16}
            color="#dc2626"
          />
          <Text className="text-sm font-medium text-red-700">
            Hapus
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}