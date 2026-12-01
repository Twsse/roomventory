import { useCallback } from 'react';
import {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/**
 * Shared motion: short and subtle. Reanimated skips these animations when the system's
 * "reduce motion" setting is on.
 */
export const duration = { press: 90, release: 160, enter: 200, exit: 140 } as const;

/** Rows, panels and empty states fade in as they appear. */
export const enterFade = FadeIn.duration(duration.enter);
export const exitFade = FadeOut.duration(duration.exit);

/**
 * Press feedback: the pressable shrinks slightly while held. Spread `handlers` on the
 * Pressable and put `style` on an Animated.View around it.
 */
export function usePressScale(amount = 0.96) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const onPressIn = useCallback(() => {
    scale.set(withTiming(amount, { duration: duration.press }));
  }, [scale, amount]);
  const onPressOut = useCallback(() => {
    scale.set(withTiming(1, { duration: duration.release }));
  }, [scale]);
  return { style, handlers: { onPressIn, onPressOut } };
}
