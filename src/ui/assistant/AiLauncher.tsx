import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { tap } from '../Button';
import { Text } from '../Text';
import { usePalette } from '../theme';
import { AiOrb } from './AiOrb';

const SIZE = 58;
let hinted = false;

// Floating ZillyAI bubble (the website's ChatbotWidget launcher). Sits above
// the tab bar at the bottom right, breathes and floats gently, and briefly
// shows an "Ask ZillyAI" hint pill. A tap opens the assistant screen.
export function AiLauncher({ bottom }: { bottom: number }) {
  const t = usePalette();
  const press = useSharedValue(1);
  const float = useSharedValue(0);
  const hint = useSharedValue(0);

  useEffect(() => {
    float.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    // Hint slides out after a beat, stays a few seconds, then tucks away —
    // once per app session.
    if (hinted) return;
    hinted = true;
    hint.value = withDelay(700, withSequence(withSpring(1, { damping: 14 }), withDelay(4200, withTiming(0, { duration: 260 }))));
  }, [float, hint]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -3 * float.value }, { scale: press.value }],
  }));
  const hintStyle = useAnimatedStyle(() => ({
    opacity: hint.value,
    transform: [{ translateX: 12 * (1 - hint.value) }, { scale: 0.9 + 0.1 * hint.value }],
  }));

  const open = () => {
    tap();
    router.push('/assistant');
  };

  return (
    <Animated.View entering={FadeIn.delay(300).duration(400)} pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <Animated.View pointerEvents="none" style={[styles.hint, { backgroundColor: t.dark ? '#16204A' : '#FFFFFF', borderColor: t.dark ? t.hairline : '#E5E7EB' }, hintStyle]}>
        <Text variant="label" style={{ fontSize: 13, color: t.text }}>
          Ask ZillyAI
        </Text>
        <Text variant="tiny" style={{ color: t.textMuted, fontWeight: '500' }}>
          Products, orders & help
        </Text>
      </Animated.View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Chat with ZillyAI"
        hitSlop={8}
        onPress={open}
        onPressIn={() => press.set(withSpring(0.9, { damping: 15 }))}
        onPressOut={() => press.set(withSpring(1, { damping: 10 }))}>
        <Animated.View style={[styles.orb, { backgroundColor: t.dark ? '#0B1230' : '#FFFFFF' }, orbStyle]}>
          <View style={[styles.ring, { borderColor: t.dark ? '#0B1230' : '#FFFFFF' }]}>
            <AiOrb size={SIZE - 6} pulse />
          </View>
          <View style={[styles.online, { borderColor: t.dark ? '#0B1230' : '#FFFFFF' }]} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  hint: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  orb: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    elevation: 14,
    shadowColor: '#4F46E5',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  ring: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 3, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  online: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
    backgroundColor: '#22C55E',
  },
});
