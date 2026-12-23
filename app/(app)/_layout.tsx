import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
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
      color={typeof color === 'number' ? '#0284c7' : (color ?? '#0284c7')}
      size={size}
    />
  ),
});

export default function AppLayout() {
  const manager = useAuth((state) => state.session?.user.role === 'MANAGER');
  useLiveEvents();
  usePushSetup();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0284c7',
        tabBarLabelStyle: { fontSize: 10 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={tab(`${manager ? 'Manager' : 'User'}`, 'thermometer-outline')}
      />
      <Tabs.Screen name="batch" options={tab('Batch', 'fish-outline')} />
      {/* {manager && (
        <Tabs.Screen name="(manager)/buyer" options={tab('Buyers', 'person-outline')} />
      )} */}
      <Tabs.Screen
        name="(manager)/buyer"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen name="persetujuan" options={tab('Persetujuan', 'checkmark-done-outline')} />
      <Tabs.Protected guard={manager}>
        <Tabs.Screen name="aktivitas" options={tab('Aktivitas', 'list-outline')} />
        <Tabs.Screen name="(manager)/chat" options={tab('Chat', 'chatbubbles-outline')} />
      </Tabs.Protected>
      <Tabs.Screen name="profil" options={tab('Profil', 'person-outline')} />
    </Tabs>
  );
}
