import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLiveEvents } from '@/hooks/useLiveEvents';
import { usePushSetup } from '@/hooks/usePushSetup';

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
      <Tabs.Screen name="index" options={tab('Ruang', 'thermometer-outline')} />
      <Tabs.Screen name="batch" options={tab('Batch', 'fish-outline')} />
      <Tabs.Screen name="persetujuan" options={tab('Persetujuan', 'checkmark-done-outline')} />
      <Tabs.Screen name="aktivitas" options={tab('Aktivitas', 'list-outline')} />
      <Tabs.Screen name="chat" options={tab('Chat', 'chatbubbles-outline')} />
      <Tabs.Screen name="profil" options={tab('Profil', 'person-outline')} />
    </Tabs>
  );
}