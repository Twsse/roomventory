import { StyleSheet, View } from 'react-native';

import { spacing } from '../theme';
import { AppText } from './app-text';

export function EmptyState({ title, message }: { title: string; message?: string }) {
  return (
    <View style={styles.root}>
      <AppText variant="heading">{title}</AppText>
      {message ? (
        <AppText muted style={styles.message}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  message: { textAlign: 'center' },
});
