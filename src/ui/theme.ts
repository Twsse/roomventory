import '@/global.css';

import { Platform } from 'react-native';

export const palette = {
  light: {
    background: '#F7F7F5',
    surface: '#FFFFFF',
    surfaceMuted: '#EFEFEC',
    border: '#DDDDD8',
    text: '#1C1C1A',
    textMuted: '#6B6B66',
    primary: '#2F6B5E',
    primaryText: '#FFFFFF',
    danger: '#B3261E',
    warning: '#B26A00',
  },
  dark: {
    background: '#121312',
    surface: '#1C1D1C',
    surfaceMuted: '#262826',
    border: '#353735',
    text: '#EDEDEA',
    textMuted: '#A3A39E',
    primary: '#6FB3A2',
    primaryText: '#0E1F1B',
    danger: '#F2867F',
    warning: '#F0B357',
  },
} as const;

export type ThemeColors = { [K in keyof typeof palette.light]: string };

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
} as const;

export const fontFamily = Platform.select({
  web: 'var(--font-display)',
  default: undefined,
});

export const typography = {
  title: { fontSize: 24, fontWeight: '700', lineHeight: 30 },
  heading: { fontSize: 18, fontWeight: '600', lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '600', lineHeight: 18 },
  caption: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** Content never stretches wider than this on large screens. */
export const maxContentWidth = 960;

/** Split list/detail screens get more room, since they show two columns. */
export const maxSplitWidth = 1280;

/** Width breakpoints shared by all layouts. */
export const breakpoints = {
  tablet: 700,
  desktop: 1100,
} as const;
