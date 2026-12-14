import '@/global.css';

import { Platform } from 'react-native';

import type { AccentName } from '@/domain/colors';
import type { FloorKind } from '@/domain/floors';

export { accentLabel, accentNames, type AccentName } from '@/domain/colors';

export const palette = {
  light: {
    /**
     * Sunset: a peach-sand ground with a faint seigaiha (wave) pattern under a soft glow
     * (rose at the top, gold at the bottom), peach-paper cards and bars, a sunset-coral
     * accent and sumi-ink text.
     */
    background: '#F4DCC6',
    /** The lines of the background's wave pattern: barely darker than the background. */
    backgroundPattern: '#EACAAE',
    /** The glow over the background, top and bottom; see `WaveBackdrop`. */
    glowTop: 'rgba(226, 140, 128, 0.28)',
    glowBottom: 'rgba(240, 186, 106, 0.24)',
    /** The header and tab bar: a lighter tone of the background. */
    bar: '#FAEADB',
    surface: '#FDF3E9',
    surfaceMuted: '#F6E4D3',
    border: '#EBD3BE',
    /** Outlines that must stay visible (input fields): at least 3:1 against surfaces. */
    inputBorder: '#8F7C69',
    text: '#2B211B',
    textMuted: '#634F40',
    primary: '#BD4B2E',
    primaryText: '#FFFFFF',
    primaryMuted: '#F8D9CB',
    /** The knob of a switch that is on: light, so it shows on the primary track in both modes. */
    switchKnob: '#FFFFFF',
    /** Crimson rather than orange-red, so errors stand apart from the persimmon accent. */
    danger: '#AE2335',
    /** Mustard rather than amber, for the same reason. */
    warning: '#946C00',
    /** Cards rely on their shadow in light mode, so the outline is barely there. */
    cardBorder: '#F0DCC9',
    cardShadow: '0px 1px 2px rgba(88, 52, 28, 0.08), 0px 6px 16px rgba(88, 52, 28, 0.1)',
    /** Shadows under taller pieces in the room planner. */
    planShadow: 'rgba(43, 33, 27, 0.25)',
  },
  dark: {
    /** Indigo ink (ai-zome) rather than brown, with the persimmon accent warm against it. */
    background: '#232831',
    backgroundPattern: '#2A303A',
    /** No glow at night. */
    glowTop: 'rgba(0, 0, 0, 0)',
    glowBottom: 'rgba(0, 0, 0, 0)',
    bar: '#2D333D',
    surface: '#2D333D',
    surfaceMuted: '#373E4A',
    border: '#454D5A',
    /** Outlines that must stay visible (input fields): at least 3:1 against surfaces. */
    inputBorder: '#7C8594',
    text: '#F2ECE4',
    textMuted: '#AEB4BE',
    /** The same sunset coral, lightened to stay warm against the indigo. */
    primary: '#F39A78',
    primaryText: '#2A140A',
    primaryMuted: '#4A3130',
    /** The knob of a switch that is on: light, so it shows on the primary track in both modes. */
    switchKnob: '#F2ECE4',
    danger: '#F28A8F',
    warning: '#E8C15A',
    /** Shadows barely show on dark backgrounds, so dark cards keep a visible outline. */
    cardBorder: '#454D5A',
    cardShadow: '0px 1px 2px rgba(0, 0, 0, 0.3), 0px 6px 16px rgba(0, 0, 0, 0.2)',
    /** Shadows under taller pieces in the room planner. */
    planShadow: 'rgba(0, 0, 0, 0.5)',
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
    plain: { fill: '#FDF3E9', line: '#FDF3E9' },
    wood: { fill: '#F6EDE0', line: '#DCC9AE' },
    tiles: { fill: '#F4F2EE', line: '#D6D0C6' },
    carpet: { fill: '#F0EAE3', line: '#F0EAE3' },
    stone: { fill: '#ECEEEE', line: '#ECEEEE' },
  },
  dark: {
    plain: { fill: '#2D333D', line: '#2D333D' },
    wood: { fill: '#352D26', line: '#4A3E32' },
    tiles: { fill: '#30353E', line: '#434A55' },
    carpet: { fill: '#332F36', line: '#332F36' },
    stone: { fill: '#2E3439', line: '#2E3439' },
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
