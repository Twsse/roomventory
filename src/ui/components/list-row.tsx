import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { enterFade, exitFade } from '../motion';

import { spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';

type Props = {
  title: string;
  subtitle?: string;
  detail?: string;
  onPress?: () => void;
  /** Draws a divider above the row; set for every row except the first in a group. */
  divider?: boolean;
  /** Highlights the row, e.g. the item shown next to the list in a split view. */
  selected?: boolean;
  /** Shown before the title, e.g. a room's colour dot. */
  leading?: ReactNode;
};

export function ListRow({ title, subtitle, detail, onPress, divider, selected, leading }: Props) {
  const colors = useTheme();
  return (
    <Animated.View entering={enterFade} exiting={exitFade}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityState={selected ? { selected } : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
          pressed && { backgroundColor: colors.surfaceMuted },
          selected && { backgroundColor: colors.primaryMuted },
        ]}>
        {leading}
        <View style={styles.text}>
          <AppText numberOfLines={1}>{title}</AppText>
          {subtitle ? (
            <AppText variant="caption" muted numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {detail ? (
          <AppText variant="caption" muted>
            {detail}
          </AppText>
        ) : null}
        {onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1, gap: 2 },
});
