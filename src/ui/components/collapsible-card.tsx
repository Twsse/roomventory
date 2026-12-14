import Ionicons from '@expo/vector-icons/Ionicons';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { enterFade } from '../motion';
import { spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';
import { Card } from './card';

type Props = PropsWithChildren<{
  title: string;
  /** A short status shown beside the title, e.g. "2 doors · 1 window". */
  summary?: string;
  open: boolean;
  onToggle: () => void;
}>;

/** A card whose content shows only while it's open; tap the title row to open or close it. */
export function CollapsibleCard({ title, summary, open, onToggle, children }: Props) {
  const colors = useTheme();
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={summary ? `${title}, ${summary}` : title}
        onPress={onToggle}
        hitSlop={spacing.sm}
        style={styles.header}>
        <AppText variant="heading" style={styles.title}>
          {title}
        </AppText>
        {summary ? (
          <AppText variant="caption" muted numberOfLines={1} style={styles.summary}>
            {summary}
          </AppText>
        ) : null}
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <Animated.View entering={enterFade} style={styles.content}>
          {children}
        </Animated.View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 32 },
  title: { flexShrink: 0 },
  summary: { flex: 1, textAlign: 'right' },
  content: { gap: spacing.sm },
});
