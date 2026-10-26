import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { radius } from '../theme';
import { useTheme } from '../use-theme';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  /** Read by screen readers, since the button has no visible text. */
  label: string;
  onPress: () => void;
};

export function IconButton({ icon, label, onPress }: Props) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: colors.surfaceMuted }]}>
      <Ionicons name={icon} size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
