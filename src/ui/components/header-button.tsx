import { Pressable, StyleSheet } from 'react-native';

import { spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';

/** A text button for a screen's header, e.g. "Edit". */
export function HeaderButton({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}>
      <AppText variant="label" style={{ color: colors.primary }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
});
