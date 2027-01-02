import { useEffect, useRef, type ComponentProps } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
  type ColorValue,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLiveEvents } from '@/hooks/useLiveEvents';
import { usePushSetup } from '@/hooks/usePushSetup';
import { useAuth } from '@/lib/auth';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Tampilan ikon: terisi dan berlatar kapsul saat tab aktif.
function TabIcon({
  icon,
  color,
  size,
  focused,
}: {
  icon: IconName;
  color: ColorValue;
  size: number;
  focused: boolean;
}) {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 1024;
  const element = (
    <Ionicons
      name={focused ? (icon.replace('-outline', '') as IconName) : icon}
      color={typeof color === 'number' ? '#19624c' : (color ?? '#19624c')}
      size={desktop ? size : 21}
    />
  );
  if (desktop) return element;
  return (
    <View
      style={{
        width: 46,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? '#d9eee3' : 'transparent',
      }}
    >
      {element}
    </View>
  );
}

type ScreenOptions = Exclude<
  NonNullable<ComponentProps<typeof Tabs>['screenOptions']>,
  (...args: never[]) => unknown
>;
type TabButtonProps = Parameters<NonNullable<ScreenOptions['tabBarButton']>>[0];

// Animasi: ikon dan label "membal" saat tab dipilih.
function AnimatedTabButton({ children, ref: _ref, href: _href, ...props }: TabButtonProps) {
  const selected = props['aria-selected'] === true;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!selected) return;
    scale.setValue(0.8);
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [selected, scale]);

  return (
    <Pressable {...props}>
      <Animated.View style={{ alignSelf: 'stretch', alignItems: 'center', transform: [{ scale }] }}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
    <TabIcon icon={icon} color={color} size={size} focused={focused} />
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
        animation: desktop ? 'none' : 'shift',
        tabBarButton:
          Platform.OS === 'web' ? undefined : (props) => <AnimatedTabButton {...props} />,
        tabBarHideOnKeyboard: !desktop,
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarVariant: desktop ? 'material' : 'uikit',
        tabBarLabelPosition: desktop ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: '#19624c',
        tabBarInactiveTintColor: '#738276',
        tabBarActiveBackgroundColor: desktop ? '#e9f4ee' : 'transparent',
        tabBarIconStyle: desktop ? undefined : { width: 46, height: 28 },
        tabBarLabelStyle: {
          fontSize: desktop ? 14 : 10,
          fontWeight: '700',
          marginTop: desktop ? 0 : 3,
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
              height: Math.ceil(70 * Math.max(1, Math.min(fontScale, 1.5))) + insets.bottom,
              paddingTop: 8,
              paddingBottom: insets.bottom,
              borderTopWidth: 0,
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              elevation: 16,
              shadowColor: '#123232',
              shadowOpacity: 0.1,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: -4 },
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
