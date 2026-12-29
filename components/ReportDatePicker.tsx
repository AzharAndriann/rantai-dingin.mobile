import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { calendarMonth, monthDays, shiftCalendarMonth } from '@/lib/report-calendar';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function ReportDatePicker({
  label,
  value,
  fallbackDate,
  onChange,
}: {
  label: string;
  value: string;
  fallbackDate: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => calendarMonth(value, fallbackDate));
  const monthLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(visibleMonth.year, visibleMonth.month - 1, 1)));
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-slate-700">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'belum dipilih'}. Buka kalender`}
        onPress={() => {
          setVisibleMonth(calendarMonth(value, fallbackDate));
          setOpen((current) => !current);
        }}
        className="min-h-12 flex-row items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-3"
      >
        <Text className="text-base text-slate-900">{value || 'Pilih tanggal'}</Text>
        <Text className="text-lg text-[#19624c]">▦</Text>
      </Pressable>
      {open && (
        <View className="max-w-[360px] gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <View className="flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bulan sebelumnya"
              onPress={() =>
                setVisibleMonth((current) => shiftCalendarMonth(current.year, current.month, -1))
              }
              className="min-h-11 min-w-11 items-center justify-center rounded-lg bg-slate-100"
            >
              <Text className="text-lg text-slate-700">‹</Text>
            </Pressable>
            <Text className="font-semibold text-slate-800">{monthLabel}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bulan berikutnya"
              onPress={() =>
                setVisibleMonth((current) => shiftCalendarMonth(current.year, current.month, 1))
              }
              className="min-h-11 min-w-11 items-center justify-center rounded-lg bg-slate-100"
            >
              <Text className="text-lg text-slate-700">›</Text>
            </Pressable>
          </View>
          <View className="flex-row flex-wrap">
            {WEEKDAYS.map((day) => (
              <Text
                key={day}
                className="basis-[14.2857%] py-2 text-center text-xs font-semibold text-slate-500"
              >
                {day}
              </Text>
            ))}
            {monthDays(visibleMonth.year, visibleMonth.month).map((date, index) => (
              <View key={`${date ?? 'blank'}-${index}`} className="basis-[14.2857%] p-0.5">
                {date && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={date}
                    accessibilityState={{ selected: date === value }}
                    onPress={() => {
                      onChange(date);
                      setOpen(false);
                    }}
                    className={`min-h-10 items-center justify-center rounded-lg ${date === value ? 'bg-[#19624c]' : 'bg-slate-50'}`}
                  >
                    <Text
                      className={date === value ? 'font-semibold text-white' : 'text-slate-800'}
                    >
                      {Number(date.slice(8))}
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
