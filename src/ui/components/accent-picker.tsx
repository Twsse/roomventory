import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { accentLabel, accentNames, spacing, type AccentName } from '../theme';
import { useAccents, useTheme } from '../use-theme';

type Props = {
  value: AccentName;
  onChange: (value: AccentName) => void;
};

const SWATCH = 36;

/** A wrapping row of colour swatches; the selected one shows a check mark. */
export function AccentPicker({ value, onChange }: Props) {
  const colors = useTheme();
  const accents = useAccents();
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {accentNames.map((name) => {
        const selected = name === value;
        return (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={accentLabel(name)}
            accessibilityState={{ selected }}
            hitSlop={4}
            onPress={() => onChange(name)}
            style={({ pressed }) => [
              styles.ring,
              { borderColor: selected ? colors.text : 'transparent' },
              pressed && { opacity: 0.7 },
            ]}>
            <View style={[styles.swatch, { backgroundColor: accents[name].base }]}>
              {selected ? <Ionicons name="checkmark" size={20} color={colors.surface} /> : null}
            </View>
          </Pressable>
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
});
