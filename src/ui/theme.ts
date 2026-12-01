import '@/global.css';

import { Platform } from 'react-native';

import type { AccentName } from '@/domain/colors';

export { accentLabel, accentNames, type AccentName } from '@/domain/colors';

export const palette = {
  light: {
    background: '#F6F3EE',
    surface: '#FFFDFA',
    surfaceMuted: '#EEE9E1',
    border: '#DED7CC',
    text: '#2A2520',
    textMuted: '#6F665C',
    primary: '#3B6A57',
    primaryText: '#FFFFFF',
    primaryMuted: '#E2ECE5',
    danger: '#B3261E',
    warning: '#A86400',
  },
  dark: {
    background: '#161412',
    surface: '#201D1A',
    surfaceMuted: '#2B2723',
    border: '#3A3530',
    text: '#EFEAE3',
    textMuted: '#A89F94',
    primary: '#7DB59E',
    primaryText: '#10201A',
    primaryMuted: '#22332B',
    danger: '#F2867F',
    warning: '#F0B357',
  },
} as const;

export type ThemeColors = { [K in keyof typeof palette.light]: string };

/**
 * Interior-style accents for rooms, lists and planner pieces. Stored by name,
 * so the values can be tuned without touching saved data. `base` works for
 * icons, dots and outlines; `soft` is a tinted background behind them.
 */
export type AccentColor = { base: string; soft: string };

export const accents = {
  light: {
    terracotta: { base: '#B5613F', soft: '#F5E3DA' },
    ochre: { base: '#A57A12', soft: '#F4EBD2' },
    sage: { base: '#5E7F5A', soft: '#E3EBDF' },
    teal: { base: '#2F7480', soft: '#DAECEE' },
    blue: { base: '#4A67A1', soft: '#E0E6F3' },
    plum: { base: '#7E4D7E', soft: '#EFE1EE' },
    rose: { base: '#B24C63', soft: '#F6E0E5' },
    walnut: { base: '#7A5A3E', soft: '#EDE4DA' },
  },
  dark: {
    terracotta: { base: '#E08F6C', soft: '#3A2720' },
    ochre: { base: '#E0B952', soft: '#362E19' },
    sage: { base: '#9DBE97', soft: '#26301F' },
    teal: { base: '#78BCC6', soft: '#1D3235' },
    blue: { base: '#93AADB', soft: '#222A3B' },
    plum: { base: '#C595C4', soft: '#33233A' },
    rose: { base: '#E68FA2', soft: '#3B2229' },
    walnut: { base: '#C29E7D', soft: '#32291F' },
  },
} as const satisfies Record<'light' | 'dark', Record<AccentName, AccentColor>>;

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
