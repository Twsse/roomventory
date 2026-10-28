import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';

type Props = {
  label: string;
  /** Smaller second line, e.g. a size. */
  detail?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
};

/** A tappable chip that does something, unlike the chips in ChipSelect which choose. */
export function ActionChip({ label, detail, icon, onPress }: Props) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
          borderColor: colors.border,
        },
      ]}>
      {icon ? <Ionicons name={icon} size={18} color={colors.primary} /> : null}
      <View>
        <AppText variant="label" numberOfLines={1}>
          {label}
        </AppText>
        {detail ? (
          <AppText variant="caption" muted numberOfLines={1}>
            {detail}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    maxWidth: 240,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm + spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
