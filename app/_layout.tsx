import '../global.css';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';

function SessionNavigator() {
  const session = useAuth((state) => state.session);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 10_000, retry: 1 }, mutations: { retry: false } },
      }),
  );

  useEffect(
    () => () => {
      void queryClient.cancelQueries();
      queryClient.clear();
    },
    [queryClient],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false, headerTransparent: false }}>
        <Stack.Protected guard={!!session} redirectTo="login">
          <Stack.Screen name="(app)" />
          <Stack.Screen name="market-prices" />
          <Stack.Screen name="temperature/new" />
          <Stack.Protected guard={session?.user.role === 'MANAGER'}>
            <Stack.Screen name="offers" />
            <Stack.Screen name="manage" />
            <Stack.Screen name="email" />
            <Stack.Screen
              name="activity/detail/[id]"
              options={{
                headerShown: true,
                title: 'Detail Aktivitas',
                headerBackTitle: 'Aktivitas',
              }}
            />
          </Stack.Protected>
          <Stack.Screen
            name="approval/detail/[id]"
            options={{
              headerShown: true,
              title: 'Detail Persetujuan',
              headerBackTitle: 'Persetujuan',
            }}
          />
          <Stack.Screen
            name="batch/new"
            options={{ headerShown: true, title: 'Tambah Batch', headerBackTitle: 'Batch' }}
          />
          <Stack.Screen
            name="room/[id]"
            options={{ headerShown: true, title: 'Riwayat Suhu', headerBackTitle: 'Ruang' }}
          />
          <Stack.Screen
            name="ubah-password"
            options={{ headerShown: true, title: 'Ubah Password', headerBackTitle: 'Profil' }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!session} redirectTo="(app)">
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}

export default function RootLayout() {
  const { ready, hydrate, session } = useAuth();
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const listener = AppState.addEventListener('change', (state) =>
      focusManager.setFocused(state === 'active'),
    );
    return () => listener.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {ready ? (
        <SessionNavigator key={session?.token ?? 'guest'} />
      ) : (
        <View className="flex-1 items-center justify-center bg-slate-50">
          <ActivityIndicator size="large" color="#0284c7" />
        </View>
      )}
    </SafeAreaProvider>
  );
}
