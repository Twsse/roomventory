import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { radius, spacing } from '../theme';
import { useTheme } from '../use-theme';

type Props = PropsWithChildren<{
  /** For the card's own placement (margins, flex); the padding comes from the card. */
  style?: ViewStyle;
  /** No padding or gap, and children clipped to the rounded corners: for lists of rows. */
  flush?: boolean;
}>;

/**
 * A raised surface. The shadow sits on an outer view and clipping on an inner one, so
 * clipping rows to the rounded corners never cuts the shadow off.
 */
export function Card({ children, style, flush }: Props) {
  const colors = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.cardBorder,
          boxShadow: colors.cardShadow,
        },
        style,
      ]}>
      <View style={flush ? styles.flush : styles.padded}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
  },
  padded: { padding: spacing.md, gap: spacing.sm },
  flush: { borderRadius: radius.md, overflow: 'hidden' },
});
