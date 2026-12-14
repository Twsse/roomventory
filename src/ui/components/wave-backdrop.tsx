import { useId } from 'react';
import { StyleSheet } from 'react-native';
import { Circle, Defs, G, LinearGradient, Pattern, Rect, Stop, Svg } from 'react-native-svg';

import { useTheme } from '../use-theme';

/** Radius of one wave in the pattern, in pixels. */
const R = 22;

/**
 * Wave centres in one tile (2R wide, R high), top row first so lower waves overlap the
 * ones above. Rows are R/2 apart and every other row is shifted by R; the rows just
 * outside the tile are included, so the pattern repeats without seams.
 */
const CENTRES: readonly [number, number][] = [
  [R, -R / 2],
  [0, 0],
  [2 * R, 0],
  [R, R / 2],
  [0, R],
  [2 * R, R],
  [R, (3 * R) / 2],
  [0, 2 * R],
  [2 * R, 2 * R],
];

const RINGS = [1, 0.75, 0.5, 0.25];

/**
 * A faint seigaiha (overlapping waves) pattern filling its parent, under a soft glow from
 * the top of the screen to the bottom (none in dark mode). Drawn behind a screen's content.
 */
export function WaveBackdrop() {
  const colors = useTheme();
  // Unique per backdrop, and without the colons useId adds (they break url(#…) on web).
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    // An explicit size: on web an <svg> doesn't stretch to its absolute insets.
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern id={`waves${id}`} patternUnits="userSpaceOnUse" width={2 * R} height={R}>
          <Rect width={2 * R} height={R} fill={colors.background} />
          {CENTRES.map(([cx, cy]) => (
            <G key={`${cx},${cy}`}>
              {RINGS.map((ring) => (
                <Circle
                  key={ring}
                  cx={cx}
                  cy={cy}
                  r={R * ring}
                  // Only the outer ring is filled: it hides the waves behind it.
                  fill={ring === 1 ? colors.background : 'none'}
                  stroke={colors.backgroundPattern}
                  strokeWidth={1}
                />
              ))}
            </G>
          ))}
        </Pattern>
        <LinearGradient id={`glow${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.glowTop} />
          <Stop offset="0.5" stopColor={colors.glowTop} stopOpacity={0} />
          <Stop offset="1" stopColor={colors.glowBottom} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#waves${id})`} />
      <Rect width="100%" height="100%" fill={`url(#glow${id})`} />
    </Svg>
  );
}
