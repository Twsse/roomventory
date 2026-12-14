import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { accentLabel, accentNames, spacing, type AccentName } from '../theme';
import { useAccents, useTheme } from '../use-theme';
import { ScalePressable } from './scale-pressable';

type Props = {
  /** null selects the "no colour" swatch (shown only with `onClear`). */
  value: AccentName | null;
  onChange: (value: AccentName) => void;
  /** Adds a first swatch for "no colour", e.g. to fall back to a default. */
  onClear?: () => void;
  clearLabel?: string;
};

const SWATCH = 36;

/** A wrapping row of colour swatches; the selected one shows a check mark. */
export function AccentPicker({ value, onChange, onClear, clearLabel = 'No colour' }: Props) {
  const colors = useTheme();
  const accents = useAccents();
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {onClear ? (
        <ScalePressable
          accessibilityRole="radio"
          accessibilityLabel={clearLabel}
          accessibilityState={{ selected: value === null }}
          hitSlop={4}
          onPress={onClear}
          style={[styles.ring, { borderColor: value === null ? colors.text : 'transparent' }]}
          scaleTo={0.9}>
          <View
            style={[
              styles.swatch,
              styles.clear,
              { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
            ]}>
            <Ionicons
              name={value === null ? 'checkmark' : 'remove'}
              size={20}
              color={colors.textMuted}
            />
          </View>
        </ScalePressable>
      ) : null}
      {accentNames.map((name) => {
        const selected = name === value;
        return (
          <ScalePressable
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={accentLabel(name)}
            accessibilityState={{ selected }}
            hitSlop={4}
            onPress={() => onChange(name)}
            style={[styles.ring, { borderColor: selected ? colors.text : 'transparent' }]}
            scaleTo={0.9}>
            <View style={[styles.swatch, { backgroundColor: accents[name].base }]}>
              {selected ? <Ionicons name="checkmark" size={20} color={colors.surface} /> : null}
            </View>
          </ScalePressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ring: {
    width: SWATCH + 8,
    height: SWATCH + 8,
    borderRadius: (SWATCH + 8) / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: SWATCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clear: { borderWidth: 1 },
});
