import { useState } from 'react';
import { Text, View } from 'react-native';
import { useTemperatureModule } from '@/api/temperature';
import { ApiRequestError } from '@/api/request';
import { FeaturePage } from '@/components/FeaturePage';
import { FeatureButton, Field, SelectField } from '@/components/FeatureControls';
import { ConfirmAction } from '@/components/ConfirmAction';
import { DetailSection, DetailItem, displayDateTime } from '@/components/DetailSection';
import { QueryFeedback } from '@/components/QueryFeedback';
export default function RecordTemperature() {
  const { useRooms, useRecord } = useTemperatureModule();
  const rooms = useRooms();
  const record = useRecord();
  const [roomId, setRoomId] = useState('');
  const [temperature, setTemperature] = useState('');
  const [note, setNote] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const room = rooms.data?.find((item) => item.id === roomId);
  const amount = Number(temperature.replace(',', '.'));
  const valid =
    !!room && !!temperature.trim() && Number.isFinite(amount) && amount >= -60 && amount <= 80;
  const saved = record.data;
  const busy = record.isPending;
  return (
    <FeaturePage
      backTo="/profil"
      title="Catat suhu manual"
      subtitle="Masukkan hasil pengecekan langsung. Waktu pencatatan mengikuti waktu server."
    >
      {!rooms.data ? (
        <QueryFeedback
          loading={rooms.isPending}
          error={rooms.error}
          empty="Pilihan ruang belum tersedia."
          retry={rooms.refetch}
        />
      ) : (
        <View className="gap-4">
          <SelectField
            label="Ruang pendingin"
            value={roomId}
            onChange={(value) => {
              if (!busy && !saved && !uncertain) setRoomId(value);
            }}
            choices={[
              { value: '', label: 'Pilih ruang' },
              ...rooms.data.map((item) => ({ value: item.id, label: item.name })),
            ]}
          />
          {!rooms.data.length && (
            <Text className="text-slate-500">Belum ada ruang di koperasi ini.</Text>
          )}
          {room && (
            <DetailSection title="Bacaan terbaru yang tersimpan">
              <DetailItem
                label="Suhu"
                value={room.readings[0] ? room.readings[0].temp_c + ' °C' : 'Belum ada bacaan'}
              />
              <DetailItem
                label="Waktu bacaan"
                value={displayDateTime(room.readings[0]?.recorded_at)}
              />
              <DetailItem label="Batas maksimum" value={room.max_temp_c + ' °C'} />
            </DetailSection>
          )}
          <Field
            label="Suhu hasil pengecekan (°C, -60 sampai 80)"
            value={temperature}
            onChangeText={setTemperature}
            keyboardType="numbers-and-punctuation"
            maxLength={12}
            editable={!busy && !saved && !uncertain}
          />
          <Field
            label="Catatan pengecekan (opsional)"
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={500}
            editable={!busy && !saved && !uncertain}
          />
          {uncertain && (
            <Text accessibilityRole="alert" className="text-amber-700">
              Hasil pencatatan belum pasti. Jangan kirim ulang otomatis. Periksa bacaan terbaru atau
              minta pengelola memeriksa audit sebelum mencatat pengukuran baru.
            </Text>
          )}
          <ConfirmAction
            label="Simpan pencatatan suhu"
            description={
              'Catat suhu ' +
              (Number.isFinite(amount) ? amount : '') +
              ' °C di ' +
              (room?.name ?? 'ruang terpilih') +
              '? Status ruang dan peringatan dapat berubah berdasarkan bacaan terbaru.'
            }
            disabled={!valid || busy || !!saved || uncertain}
            refresh={rooms.refetch}
            execute={async () => {
              try {
                await record.mutateAsync({ roomId, tempC: amount, note: note.trim() });
              } catch (failure) {
                if (failure instanceof ApiRequestError && failure.uncertain) setUncertain(true);
                throw failure;
              }
            }}
          />
          <FeatureButton
            label="Perbarui bacaan ruang"
            disabled={rooms.isFetching}
            onPress={() => {
              void rooms.refetch();
            }}
          />
          {saved && (
            <DetailSection title="Suhu berhasil dicatat">
              <DetailItem label="Suhu tersimpan" value={saved.temp_c + ' °C'} />
              <DetailItem label="Waktu" value={displayDateTime(saved.recorded_at)} />
              <DetailItem label="Status ruang" value={saved.status} />
              {!saved.became_latest && (
                <Text className="text-amber-700">
                  Ada bacaan yang lebih baru. Status ruang mengikuti bacaan terbaru tersebut.
                </Text>
              )}
              <FeatureButton
                label="Catat pengukuran baru"
                onPress={() => {
                  record.reset();
                  setTemperature('');
                  setNote('');
                  setUncertain(false);
                }}
              />
            </DetailSection>
          )}
        </View>
      )}
    </FeaturePage>
  );
}
