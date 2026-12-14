import { Platform, StyleSheet, Switch, View } from 'react-native';

import { spacing } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';

type Props = {
  label: string;
  /** A short explanation under the label. */
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

/** A setting that is on or off: label and description on the left, a switch on the right. */
export function ToggleRow({ label, description, value, onValueChange }: Props) {
  const colors = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="label">{label}</AppText>
        {description ? (
          <AppText variant="caption" muted>
            {description}
          </AppText>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        // Off: a muted knob on a light track, so it stands out from the card. On: a light
        // knob on the primary track.
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={value ? colors.switchKnob : colors.textMuted}
        ios_backgroundColor={colors.border}
        // react-native-web colours the "on" knob with its own prop.
        {...(Platform.OS === 'web' ? { activeThumbColor: colors.switchKnob } : null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: spacing.xs / 2 },
});
