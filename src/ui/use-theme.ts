import { useColorScheme } from 'react-native';

import type { FloorKind } from '@/domain/floors';

import {
  accents,
  floors,
  palette,
  type AccentColor,
  type AccentName,
  type FloorColor,
  type ThemeColors,
} from './theme';

export function useTheme(): ThemeColors {
  return useColorScheme() === 'dark' ? palette.dark : palette.light;
}

/** All accents for the current colour scheme, keyed by name. */
export function useAccents(): Record<AccentName, AccentColor> {
  return useColorScheme() === 'dark' ? accents.dark : accents.light;
}

/** Floor tints and line colours for the current colour scheme, keyed by floor kind. */
export function useFloors(): Record<FloorKind, FloorColor> {
  return useColorScheme() === 'dark' ? floors.dark : floors.light;
}
