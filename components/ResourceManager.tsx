import { useRef, useState, type ReactNode } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import type { useResourceModule } from '@/api/resource';
import type { ApiQuery } from '@/api/base';
import { ApiRequestError } from '@/api/request';
import { useAuth } from '@/lib/auth';
import { FeaturePage } from './FeaturePage';
import { FeatureButton, Field, SelectField, ListSearch } from './FeatureControls';
import { ConfirmAction } from './ConfirmAction';
import { QueryFeedback } from './QueryFeedback';
import Pagination from './Pagination';
export interface EditorField {
  key: string;
  label: string;
  kind?: 'text' | 'number' | 'password' | 'email';
  maxLength?: number;
  onlyEdit?: boolean;
  choices?: { value: string; label: string }[];
}
type Module<T extends { id: string }, P extends object> = ReturnType<
  typeof useResourceModule<T, P>
>;
function Editor<T extends { id: string }, P extends object>({
  item,
  fields,
  initialValues,
  parse,
  save,
  close,
}: {
  item: T | null;
  fields: EditorField[];
  initialValues: (item: T | null) => Record<string, string>;
  parse: (values: Record<string, string>, item: T | null) => P;
  save: (input: { id?: string; values: P }) => Promise<T>;
  close: () => void;
}) {
  const [values, setValues] = useState(() => initialValues(item));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const submit = async () => {
    if (lock.current || uncertain) return;
    setError(null);
    let payload: P;
    try {
      payload = parse(values, item);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Periksa isian.');
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await save({ id: item?.id, values: payload });
      close();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Penyimpanan gagal.');
      setUncertain(failure instanceof ApiRequestError && failure.uncertain);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <View className="gap-4 rounded-2xl bg-white p-5">
      <Text className="text-xl font-bold text-slate-900">{item ? 'Ubah data' : 'Tambah data'}</Text>
      {fields
        .filter((field) => !field.onlyEdit || item)
        .map((field) =>
          field.choices ? (
            <SelectField
              key={field.key}
              label={field.label}
              choices={field.choices}
              value={values[field.key] ?? ''}
              onChange={(value) => {
                if (!busy) setValues((current) => ({ ...current, [field.key]: value }));
              }}
            />
          ) : (
            <Field
              key={field.key}
              label={field.label}
              value={values[field.key] ?? ''}
              onChangeText={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
              maxLength={field.maxLength ?? 120}
              editable={!busy}
              autoCapitalize={
                field.kind === 'email' || field.kind === 'password' ? 'none' : 'sentences'
              }
              secureTextEntry={field.kind === 'password'}
              keyboardType={
                field.kind === 'number'
                  ? 'numbers-and-punctuation'
                  : field.kind === 'email'
                    ? 'email-address'
                    : 'default'
              }
            />
          ),
        )}
      {error && (
        <Text accessibilityRole="alert" className="text-red-600">
          {error}
        </Text>
      )}
      {uncertain && (
        <Text className="text-amber-700">
          Hasil penyimpanan belum pasti. Tutup formulir lalu periksa daftar terbaru sebelum mencoba
          lagi.
        </Text>
      )}
      <View className="flex-row flex-wrap gap-3">
        <FeatureButton label="Tutup" disabled={busy} onPress={close} />
        <FeatureButton
          label={busy ? 'Menyimpan…' : 'Simpan'}
          disabled={busy || uncertain}
          onPress={() => {
            void submit();
          }}
        />
      </View>
    </View>
  );
}
export function ResourceManager<T extends { id: string }, P extends object>({
  title,
  subtitle,
  module,
  fields,
  initialValues,
  parse,
  renderRow,
  removeLabel = 'Hapus',
  removeDescription,
  canRemove,
}: {
  title: string;
  subtitle: string;
  module: Module<T, P>;
  fields: EditorField[];
  initialValues: (item: T | null) => Record<string, string>;
  parse: (values: Record<string, string>, item: T | null) => P;
  renderRow: (item: T) => ReactNode;
  removeLabel?: string;
  removeDescription: string;
  canRemove?: (item: T) => boolean;
}) {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const [query, setQuery] = useState<ApiQuery>({ page: 1, page_size: 20 });
  const list = module.useList(query);
  const save = module.useSave();
  const remove = module.useRemove();
  const [editor, setEditor] = useState<{ item: T | null } | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const editLock = useRef(false);
  const edit = async (item: T) => {
    if (editLock.current) return;
    editLock.current = true;
    setLoadingId(item.id);
    setEditError(null);
    try {
      setEditor({ item: await module.fetchDetail(item.id) });
    } catch (failure) {
      setEditError(failure instanceof Error ? failure.message : 'Detail gagal dimuat.');
    } finally {
      editLock.current = false;
      setLoadingId(null);
    }
  };
  if (!manager) return <Redirect href="/" />;
  return (
    <FeaturePage
      title={title}
      subtitle={subtitle}
      action={<FeatureButton label="+ Tambah" onPress={() => setEditor({ item: null })} />}
    >
      <ListSearch
        onSearch={(search) =>
          setQuery((current) => ({ ...current, page: 1, search: search || undefined }))
        }
      />
      <FeatureButton
        label={list.isFetching ? 'Memperbarui…' : 'Perbarui'}
        disabled={list.isFetching}
        onPress={() => {
          void list.refetch();
        }}
      />
      {(list.error || editError) && (
        <Text accessibilityRole="alert" className="text-red-600">
          {list.error?.message ?? editError}
        </Text>
      )}
      {list.data?.data.map((item) => (
        <View key={item.id} className="gap-4 rounded-2xl border border-slate-200 bg-white p-5">
          {renderRow(item)}
          <View className="flex-row flex-wrap gap-3">
            <FeatureButton
              label={loadingId === item.id ? 'Memuat…' : 'Ubah'}
              disabled={!!loadingId || save.isPending || remove.isPending}
              onPress={() => {
                void edit(item);
              }}
            />
            <ConfirmAction
              label={removeLabel}
              description={removeDescription}
              disabled={
                save.isPending || remove.isPending || (canRemove ? !canRemove(item) : false)
              }
              refresh={list.refetch}
              execute={async () => {
                await remove.mutateAsync(item.id);
                setQuery((current) => ({ ...current, page: 1 }));
              }}
            />
          </View>
        </View>
      ))}
      {!list.data?.data.length && (
        <QueryFeedback
          loading={list.isPending}
          error={list.error}
          empty="Tidak ada data sesuai pencarian."
          retry={list.refetch}
        />
      )}
      {list.data && <Pagination meta={list.data.meta} query={query} setQuery={setQuery} />}
      <Modal
        visible={editor !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!save.isPending) setEditor(null);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/40 p-4">
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{ width: '100%', maxWidth: 560 }}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 24 }}
          >
            {editor && (
              <Editor
                key={editor.item?.id ?? 'new'}
                item={editor.item}
                fields={fields}
                initialValues={initialValues}
                parse={parse}
                save={save.mutateAsync}
                close={() => {
                  setEditor(null);
                  setQuery((current) => ({ ...current, page: 1 }));
                  void list.refetch();
                }}
              />
            )}
          </ScrollView>
        </View>
      </Modal>
    </FeaturePage>
  );
}
