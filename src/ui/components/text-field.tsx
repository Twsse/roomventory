import { StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { fontFamily, radius, spacing, typography } from '../theme';
import { useTheme } from '../use-theme';
import { AppText } from './app-text';

type Props = Omit<TextInputProps, 'style'> & {
  label?: string;
  hint?: string;
  error?: string | null;
  /** Style for the wrapper, e.g. `{ flex: 1 }` when placed in a row. */
  containerStyle?: ViewStyle;
};

export function TextField({ label, hint, error, multiline, containerStyle, ...rest }: Props) {
  const colors = useTheme();
  return (
    <View style={[styles.root, containerStyle]}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        style={[
          styles.input,
          typography.body,
          {
            fontFamily,
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
          },
          multiline && styles.multiline,
        ]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" style={{ color: colors.danger }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" muted>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xs },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + spacing.xs,
    paddingVertical: spacing.sm,
  },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
});
