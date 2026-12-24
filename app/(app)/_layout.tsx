import type { ComponentProps } from 'react';
import { Platform, useWindowDimensions, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLiveEvents } from '@/hooks/useLiveEvents';
import { usePushSetup } from '@/hooks/usePushSetup';
import { useAuth } from '@/lib/auth';

const tab = (title: string, icon: ComponentProps<typeof Ionicons>['name']) => ({
  title,
  tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons
      name={icon}
      color={typeof color === 'number' ? '#19624c' : (color ?? '#19624c')}
      size={size}
    />
  ),
});

export default function AppLayout() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const desktop = Platform.OS === 'web' && width >= 1024;
  useLiveEvents();
  usePushSetup();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: !desktop,
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarVariant: desktop ? 'material' : 'uikit',
        tabBarLabelPosition: desktop ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: '#19624c',
        tabBarInactiveTintColor: '#738276',
        tabBarActiveBackgroundColor: '#e9f4ee',
        tabBarLabelStyle: {
          fontSize: desktop ? 14 : 10,
          fontWeight: '600',
          textAlign: desktop ? 'left' : 'center',
        },
        tabBarStyle: desktop
          ? {
              width: 216,
              paddingTop: 28,
              backgroundColor: '#ffffff',
              borderRightWidth: 1,
              borderRightColor: '#e1e9e5',
            }
          : {
              backgroundColor: '#ffffff',
              height: Math.ceil(64 * Math.max(1, Math.min(fontScale, 1.5))) + insets.bottom,
              paddingBottom: insets.bottom,
            },
        tabBarItemStyle: desktop
          ? { borderRadius: 12, marginHorizontal: 12, marginVertical: 4 }
          : { minWidth: 0 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ ...tab('Suhu', 'thermometer-outline'), href: manager ? null : undefined }}
      />
      <Tabs.Protected guard={manager}>
        <Tabs.Screen
          name="dashboard"
          options={{
            ...tab('Dashboard', 'grid-outline'),
            tabBarLabel: desktop ? 'Dashboard' : 'Beranda',
          }}
        />
      </Tabs.Protected>
      <Tabs.Screen name="batch" options={tab('Batch', 'fish-outline')} />
      <Tabs.Protected guard={manager}>
        <Tabs.Screen
          name="(manager)/buyer"
          options={{ ...tab('Pembeli', 'people-outline'), href: desktop ? undefined : null }}
        />
      </Tabs.Protected>
      <Tabs.Screen
        name="persetujuan"
        options={{
          ...tab('Persetujuan', 'checkmark-done-outline'),
          tabBarLabel: desktop ? 'Persetujuan' : 'Usulan',
        }}
      />
      <Tabs.Protected guard={manager}>
        <Tabs.Screen name="aktivitas" options={tab('Aktivitas', 'list-outline')} />
        <Tabs.Screen name="(manager)/chat" options={tab('Chat', 'chatbubbles-outline')} />
      </Tabs.Protected>
      <Tabs.Screen name="profil" options={tab('Profil', 'person-outline')} />
      <Tabs.Screen name="beranda" options={{ href: null }} />
      <Tabs.Screen name="suhu" options={{ href: null }} />
    </Tabs>
  );
}
