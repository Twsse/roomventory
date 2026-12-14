import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';
import { Button } from './button';

type Action = { label: string; onPress: () => void };

type Props = {
  title: string;
  message: string;
  /** Technical detail, shown small and muted (development builds only, by the callers). */
  detail?: string;
  primary: Action;
  secondary?: Action;
};

const CIRCLE = 72;

/**
 * Full-screen message for when something failed, in the same style as EmptyState. Kept
 * free of navigation and app context so it also works when the app itself failed to start.
 */
export function ErrorState({ title, message, detail, primary, secondary }: Props) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop: spacing.lg + insets.top,
          paddingBottom: spacing.lg + insets.bottom,
        },
      ]}>
      <View style={[styles.circle, { backgroundColor: colors.primaryMuted }]}>
        <Ionicons name="alert-circle-outline" size={32} color={colors.danger} />
      </View>
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      <AppText muted style={[styles.center, styles.message]}>
        {message}
      </AppText>
      {detail ? (
        <AppText variant="caption" muted selectable style={[styles.center, styles.message]}>
          {detail}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        <Button label={primary.label} onPress={primary.onPress} />
        {secondary ? (
          <Button label={secondary.label} variant="secondary" onPress={secondary.onPress} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  center: { textAlign: 'center' },
  message: { maxWidth: 360 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
