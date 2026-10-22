import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { maxContentWidth, spacing } from '../theme';
import { useTheme } from '../use-theme';

type Props = PropsWithChildren<{ scroll?: boolean }>;

/** Page container: themed background, centred column capped at maxContentWidth. */
export function Screen({ children, scroll = true }: Props) {
  const colors = useTheme();
  const content = <View style={styles.content}>{children}</View>;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll}>{content}</ScrollView> : content}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1 },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
});
