import { StyleSheet, View } from 'react-native';

import type { AccentName } from '../theme';
import { useAccents, useTheme } from '../use-theme';

/**
 * A small round marker in an accent colour, e.g. a room's colour next to its name.
 * `null` draws an empty ring, so rows without a room keep the same alignment.
 */
export function ColorDot({ color, size = 10 }: { color: AccentName | null; size?: number }) {
  const colors = useTheme();
  const accents = useAccents();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2 },
        color
          ? { backgroundColor: accents[color].base }
          : { borderWidth: 1.5, borderColor: colors.inputBorder },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: { flexShrink: 0 },
});
