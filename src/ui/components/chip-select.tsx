import { StyleSheet, View } from 'react-native';

import { radius, spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';
import { ScalePressable } from './scale-pressable';

type Option<T> = { value: T; label: string };

type Props<T> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Single choice from a wrapping row of chips; suits lists too long for a segmented control. */
export function ChipSelect<T extends string | number | null>({
  options,
  value,
  onChange,
}: Props<T>) {
  const colors = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <ScalePressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.chip,
              {
                backgroundColor: selected ? colors.primary : colors.surfaceMuted,
                borderColor: selected ? colors.primary : colors.border,
              },
            ]}>
            <AppText variant="label" style={{ color: selected ? colors.primaryText : colors.text }}>
              {option.label}
            </AppText>
          </ScalePressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
