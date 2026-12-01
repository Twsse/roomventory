import { useColorScheme } from 'react-native';

import { accents, palette, type AccentColor, type AccentName, type ThemeColors } from './theme';

export function useTheme(): ThemeColors {
  return useColorScheme() === 'dark' ? palette.dark : palette.light;
}

/** All accents for the current colour scheme, keyed by name. */
export function useAccents(): Record<AccentName, AccentColor> {
  return useColorScheme() === 'dark' ? accents.dark : accents.light;
}
