import { useEffect, useRef } from 'react';
import { Animated, Pressable, Text } from 'react-native';
import { SegarLautLogo } from '@/components/SegarLautLogo';

export function LoginIntro({ onDone }: { onDone: () => void }) {
  const logo = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const screen = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.sequence([
      Animated.spring(logo, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.timing(title, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.delay(900), // lama logo diam di layar
      Animated.timing(screen, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => animation.stop();
  }, [logo, title, screen, onDone]);

  return (
    <Animated.View style={{ flex: 1, opacity: screen }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="SegarLaut. Ketuk untuk lanjut ke halaman masuk"
        onPress={onDone}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}
      >
        <Animated.View style={{ opacity: logo, transform: [{ scale: logo }] }}>
          <SegarLautLogo size={120} />
        </Animated.View>
        <Animated.View
          style={{
            alignItems: 'center',
            marginTop: 24,
            opacity: title,
            transform: [
              { translateY: title.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
            ],
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 34, fontWeight: '700' }}>SegarLaut</Text>
          <Text style={{ color: '#B8E5DD', fontSize: 16, marginTop: 8, textAlign: 'center' }}>
            Rantai dingin terjaga, hasil laut tetap segar
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
