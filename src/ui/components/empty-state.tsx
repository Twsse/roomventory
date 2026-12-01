import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { enterFade } from '../motion';
import { spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';
import { Button } from './button';

type Props = {
  title: string;
  message?: string;
  /** Shown in a soft circle above the title; use the same icon as the related tab. */
  icon?: ComponentProps<typeof Ionicons>['name'];
  action?: { label: string; onPress: () => void };
};

const CIRCLE = 72;

export function EmptyState({ title, message, icon, action }: Props) {
  const colors = useTheme();
  return (
    <Animated.View entering={enterFade} style={styles.root}>
      {icon ? (
        <View style={[styles.circle, { backgroundColor: colors.primaryMuted }]}>
          <Ionicons name={icon} size={32} color={colors.primary} />
        </View>
      ) : null}
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {message ? (
        <AppText muted style={[styles.center, styles.message]}>
          {message}
        </AppText>
      ) : null}
      {action ? (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </Animated.View>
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
  action: { marginTop: spacing.sm },
});
