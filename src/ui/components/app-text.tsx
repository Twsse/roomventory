import { Text, type TextProps } from 'react-native';

import { typography, type TypographyVariant } from '../theme';
import { useTheme } from '../use-theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  muted?: boolean;
};

export function AppText({ variant = 'body', muted, style, ...rest }: Props) {
  const colors = useTheme();
  return (
    <Text
      // Titles and headings are announced as headings, so screen readers can jump between them.
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : undefined}
      style={[typography[variant], { color: muted ? colors.textMuted : colors.text }, style]}
      {...rest}
    />
  );
}
