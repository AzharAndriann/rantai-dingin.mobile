import { Text, View } from 'react-native';
import { useUserModule } from '@/api/user';
import { ResourceManager, type EditorField } from '@/components/ResourceManager';
import type { ManagedUser, UserPayload } from '@/api/user/types';
import { useAuth } from '@/lib/auth';
const fields: EditorField[] = [
  { key: 'name', label: 'Nama', maxLength: 120 },
  { key: 'email', label: 'Email', kind: 'email', maxLength: 254 },
  {
    key: 'role',
    label: 'Peran',
    choices: [
      { value: 'STAFF', label: 'STAFF' },
      { value: 'MANAGER', label: 'MANAGER' },
    ],
  },
  {
    key: 'password',
    label: 'Password (minimal 12 karakter; saat edit boleh kosong)',
    kind: 'password',
    maxLength: 200,
  },
  {
    key: 'is_active',
    label: 'Status akun',
    onlyEdit: true,
    choices: [
      { value: 'true', label: 'Aktif' },
      { value: 'false', label: 'Nonaktif' },
    ],
  },
];
function initial(item: ManagedUser | null) {
  return {
    name: item?.name ?? '',
    email: item?.email ?? '',
    role: item?.role ?? 'STAFF',
    password: '',
    is_active: String(item?.is_active ?? true),
  };
}
function parse(values: Record<string, string>, item: ManagedUser | null): UserPayload {
  const name = values.name?.trim() ?? '';
  const email = values.email?.trim().toLowerCase() ?? '';
  const password = values.password ?? '';
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error('Isi nama dan alamat email yang valid.');
  if ((!item || password) && (password.length < 12 || password.length > 200))
    throw new Error('Password harus 12–200 karakter.');
  if (values.role !== 'MANAGER' && values.role !== 'STAFF')
    throw new Error('Pilih peran yang valid.');
  return {
    name,
    email,
    role: values.role,
    ...(password ? { password } : {}),
    ...(item ? { is_active: values.is_active === 'true' } : {}),
  };
}
export default function Users() {
  const module = useUserModule();
  const currentId = useAuth((state) => state.session?.user.id);
  return (
    <ResourceManager
      title="Pengguna koperasi"
      subtitle="Perubahan password, peran, atau status mencabut sesi akun terkait. Jika mengubah akses akun sendiri, Anda harus login kembali."
      module={module}
      fields={fields}
      initialValues={initial}
      parse={parse}
      removeLabel="Nonaktifkan"
      removeDescription="Nonaktifkan akun dan cabut sesinya. Riwayat aktivitas tetap tersimpan. Pengelola aktif terakhir tidak dapat dinonaktifkan."
      canRemove={(item) => item.id !== currentId && item.is_active}
      renderRow={(item) => (
        <View className="gap-2">
          <Text className="text-lg font-bold text-slate-900">{item.name}</Text>
          <Text className="text-slate-600">{item.email}</Text>
          <Text className="font-semibold text-[#19624c]">
            {item.role} · {item.is_active ? 'Aktif' : 'Nonaktif'}
          </Text>
        </View>
      )}
    />
  );
}
