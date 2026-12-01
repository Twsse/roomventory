import { StyleSheet, Text, View } from 'react-native';

import { monogram } from '@/domain/monogram';

import { fonts, radius, type AccentName } from '../theme';
import { useAccents, useTheme } from '../use-theme';

type Props = {
  /** The tile shows this name's first letter, or the first letters of its first two words. */
  name: string;
  /** Tints the tile; null uses neutral colours. */
  color: AccentName | null;
  size?: number;
};

/** A rounded tile with a name's initials, e.g. a list in its colour. */
export function MonogramTile({ name, color, size = 40 }: Props) {
  const colors = useTheme();
  const accents = useAccents();
  const tint = color ? accents[color] : { base: colors.textMuted, soft: colors.surfaceMuted };
  const letters = monogram(name);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[styles.tile, { width: size, height: size, backgroundColor: tint.soft }]}>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[
          styles.letters,
          {
            color: tint.base,
            fontSize: Math.round(size * (letters.length > 1 ? 0.36 : 0.44)),
            fontFamily: fonts.display,
          },
        ]}>
        {letters}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexShrink: 0,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letters: { fontWeight: 'normal', includeFontPadding: false, textAlign: 'center' },
});
