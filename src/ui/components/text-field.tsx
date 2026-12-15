import { StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { radius, spacing, typography } from '../theme';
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
        // Fields without a visible label (e.g. inline inputs) fall back to their placeholder.
        accessibilityLabel={label ?? rest.placeholder}
        // Read after the label, so the error or hint is heard when the field is focused.
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        style={[
          styles.input,
          typography.body,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.inputBorder,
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
