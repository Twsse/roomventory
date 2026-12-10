import '@/global.css';

import { Platform } from 'react-native';

import type { AccentName } from '@/domain/colors';
import type { FloorKind } from '@/domain/floors';

export { accentLabel, accentNames, type AccentName } from '@/domain/colors';

export const palette = {
  light: {
    background: '#F6F3EE',
    surface: '#FFFDFA',
    surfaceMuted: '#EEE9E1',
    border: '#DED7CC',
    /** Outlines that must stay visible (input fields): at least 3:1 against surfaces. */
    inputBorder: '#948A7E',
    text: '#2A2520',
    textMuted: '#6F665C',
    primary: '#3B6A57',
    primaryText: '#FFFFFF',
    primaryMuted: '#E2ECE5',
    /** The knob of a switch that is on: light, so it shows on the primary track in both modes. */
    switchKnob: '#FFFFFF',
    danger: '#B3261E',
    warning: '#A86400',
    /** Cards rely on their shadow in light mode, so the outline is barely there. */
    cardBorder: '#ECE6DC',
    cardShadow: '0px 1px 2px rgba(42, 37, 32, 0.05), 0px 6px 16px rgba(42, 37, 32, 0.07)',
    /** Shadows under taller pieces in the room planner. */
    planShadow: 'rgba(42, 37, 32, 0.22)',
  },
  dark: {
    background: '#161412',
    surface: '#201D1A',
    surfaceMuted: '#2B2723',
    border: '#3A3530',
    /** Outlines that must stay visible (input fields): at least 3:1 against surfaces. */
    inputBorder: '#756C63',
    text: '#EFEAE3',
    textMuted: '#A89F94',
    primary: '#7DB59E',
    primaryText: '#10201A',
    primaryMuted: '#22332B',
    /** The knob of a switch that is on: light, so it shows on the primary track in both modes. */
    switchKnob: '#EFEAE3',
    danger: '#F2867F',
    warning: '#F0B357',
    /** Shadows barely show on dark backgrounds, so dark cards keep a visible outline. */
    cardBorder: '#3A3530',
    cardShadow: '0px 1px 2px rgba(0, 0, 0, 0.35), 0px 6px 16px rgba(0, 0, 0, 0.25)',
    /** Shadows under taller pieces in the room planner. */
    planShadow: 'rgba(0, 0, 0, 0.6)',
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

/**
 * Floor finishes in the room planner: a flat tint, and the colour of its plank or tile
 * lines. Kept close to the surface colour so furniture and the grid stay in front.
 */
export type FloorColor = { fill: string; line: string };

export const floors = {
  light: {
    plain: { fill: '#FFFDFA', line: '#FFFDFA' },
    wood: { fill: '#F6EDE0', line: '#DCC9AE' },
    tiles: { fill: '#F4F2EE', line: '#D6D0C6' },
    carpet: { fill: '#F0EAE3', line: '#F0EAE3' },
    stone: { fill: '#ECEEEE', line: '#ECEEEE' },
  },
  dark: {
    plain: { fill: '#201D1A', line: '#201D1A' },
    wood: { fill: '#29231C', line: '#3F3528' },
    tiles: { fill: '#232220', line: '#38352F' },
    carpet: { fill: '#272220', line: '#272220' },
    stone: { fill: '#1E2122', line: '#1E2122' },
  },
} as const satisfies Record<'light' | 'dark', Record<FloorKind, FloorColor>>;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
} as const;

/**
 * Titles and headings use Fraunces (loaded in the root layout); body text uses the
 * platform's system font. The display font file is a single weight, so its styles keep
 * fontWeight 'normal' — Android would otherwise fall back to the system font.
 */
export const fonts = {
  display: 'Fraunces_600SemiBold',
  body: Platform.select({ web: 'var(--font-body)', default: undefined }),
} as const;

export const typography = {
  title: { fontFamily: fonts.display, fontSize: 26, fontWeight: 'normal', lineHeight: 32 },
  heading: { fontFamily: fonts.display, fontSize: 19, fontWeight: 'normal', lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 16, fontWeight: '400', lineHeight: 22 },
  label: { fontFamily: fonts.body, fontSize: 14, fontWeight: '600', lineHeight: 18 },
  caption: { fontFamily: fonts.body, fontSize: 13, fontWeight: '400', lineHeight: 18 },
} as const;

/** Navigation header titles use the display font, like titles and headings on the page. */
export const headerTitleStyle = { fontFamily: fonts.display, fontWeight: 'normal' } as const;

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
