import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mb-4 gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="text-base font-bold text-slate-900">{title}</Text>
      {children}
    </View>
  );
}

export function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View className="gap-1">
      <Text className="text-sm text-slate-500">{label}</Text>
      <Text selectable className="leading-6 text-slate-900">
        {value ?? '—'}
      </Text>
    </View>
  );
}

function redact(value: unknown, depth = 0): unknown {
  if (depth > 8) return '[Data terlalu dalam]';
  if (typeof value === 'string') return value.length > 2000 ? value.slice(0, 2000) + '…' : value;
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => redact(item, depth + 1));
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 50)
        .map(([key, item]) => [
          key,
          /password|secret|token|authorization|api.?key|credential/i.test(key)
            ? '[Disembunyikan]'
            : redact(item, depth + 1),
        ]),
    );
  return value;
}

export function DetailJson({ title, value }: { title: string; value: unknown }) {
  const text =
    value === null || value === undefined
      ? 'Tidak ada data.'
      : JSON.stringify(redact(value), null, 2);
  return (
    <DetailSection title={title}>
      <Text selectable className="text-sm leading-6 text-slate-700">
        {text.slice(0, 8000)}
      </Text>
      {text.length > 8000 && (
        <Text className="text-xs text-slate-500">Tampilan data dibatasi.</Text>
      )}
    </DetailSection>
  );
}

export function displayDateTime(value: string | null | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return '—';
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value)) + ' WIB'
  );
}
