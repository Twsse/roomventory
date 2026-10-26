import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '../theme';
import { AppText } from './app-text';
import { Button } from './button';
import { Card } from './card';

type Props = {
  title: string;
  action?: { label: string; onPress: () => void };
  /** Shown instead of the rows when there are none. */
  emptyText: string;
  /** ListRows; each should set `divider`, since the header sits above them. */
  children: ReactNode[];
};

/** A card with a heading, an optional action button and a list of rows. */
export function ListSection({ title, action, emptyText, children }: Props) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">{title}</AppText>
        {action ? (
          <Button label={action.label} variant="secondary" onPress={action.onPress} />
        ) : null}
      </View>
      {children.length === 0 ? (
        <AppText muted style={styles.empty}>
          {emptyText}
        </AppText>
      ) : (
        children
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, gap: 0, overflow: 'hidden' },
  header: {
    minHeight: 44 + spacing.md * 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  empty: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },
});
