import '../global.css';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { BackButton } from '@/components/BackButton';
import { ConnectionBanner } from '@/components/ConnectionBanner';
import { retryRead } from '@/lib/request-error';

function SessionNavigator() {
  const session = useAuth((state) => state.session);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 10_000, retry: retryRead, networkMode: 'always' },
          mutations: { retry: false, networkMode: 'always' },
        },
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
      <View className="flex-1">
        <Stack
          screenOptions={{
            headerShown: false,
            headerTransparent: false,
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Protected guard={!!session} redirectTo="login">
            <Stack.Screen name="(app)" />
            <Stack.Screen name="market-prices" />
            <Stack.Screen name="temperature/new" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="batch/detail/[id]" />
            <Stack.Screen name="batch/edit/[id]" />
            <Stack.Protected guard={session?.user.role === 'MANAGER'}>
              <Stack.Screen name="offers" />
              <Stack.Screen name="manage" />
              <Stack.Screen name="email" />
              <Stack.Screen name="buyer/create" />
              <Stack.Screen name="buyer/update/[id]" />
              <Stack.Screen
                name="activity/detail/[id]"
                options={{
                  headerShown: true,
                  title: 'Detail Aktivitas',
                  headerBackVisible: false,
                  headerLeft: () => <BackButton fallback="/aktivitas" />,
                }}
              />
            </Stack.Protected>
            <Stack.Screen
              name="approval/detail/[id]"
              options={{
                headerShown: true,
                title: 'Detail Persetujuan',
                headerBackVisible: false,
                headerLeft: () => <BackButton fallback="/persetujuan" />,
              }}
            />
            <Stack.Screen
              name="batch/new"
              options={{
                headerShown: true,
                title: 'Tambah Batch',
                headerBackVisible: false,
                headerLeft: () => <BackButton fallback="/batch" />,
              }}
            />
            <Stack.Screen
              name="room/[id]"
              options={{
                headerShown: true,
                title: 'Riwayat Suhu',
                headerBackVisible: false,
                headerLeft: () => <BackButton fallback="/dashboard" />,
              }}
            />
            <Stack.Screen
              name="ubah-password"
              options={{ headerShown: false, title: 'Ubah Password' }}
            />
          </Stack.Protected>
          <Stack.Protected guard={!session} redirectTo="(app)">
            <Stack.Screen name="login" />
          </Stack.Protected>
        </Stack>
        <ConnectionBanner />
      </View>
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
