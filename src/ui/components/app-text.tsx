import { Text, type TextProps } from 'react-native';

import { fontFamily, typography, type TypographyVariant } from '../theme';
import { useTheme } from '../use-theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  muted?: boolean;
};

export function AppText({ variant = 'body', muted, style, ...rest }: Props) {
  const colors = useTheme();
  return (
    <Text
      style={[
        typography[variant],
        { fontFamily, color: muted ? colors.textMuted : colors.text },
        style,
      ]}
      {...rest}
    />
  );
}
