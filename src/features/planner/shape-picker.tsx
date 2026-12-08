import { StyleSheet, View } from 'react-native';

import type { FootprintShape } from '@/domain/planner';
import { AppText, SegmentedControl, spacing } from '@/ui';

type Outline = 'rect' | 'round' | 'l';

const outlines = [
  { value: 'rect', label: 'Rectangle' },
  { value: 'round', label: 'Round' },
  { value: 'l', label: 'L-shape' },
] as const;

const sides = [
  { value: 'l-left', label: 'Extra part left' },
  { value: 'l-right', label: 'Extra part right' },
] as const;

function outlineOf(shape: FootprintShape): Outline {
  return shape === 'l-left' || shape === 'l-right' ? 'l' : shape;
}

/**
 * Picks a piece's outline: a rectangle, round (circle or oval) or L-shaped. An L also picks
 * which end of the front its extra part sticks out from, seen from above with the piece
 * facing the bottom wall.
 */
export function ShapePicker({
  value,
  onChange,
}: {
  value: FootprintShape;
  onChange: (shape: FootprintShape) => void;
}) {
  const outline = outlineOf(value);
  return (
    <View style={styles.field}>
      <AppText variant="label">Shape</AppText>
      <SegmentedControl<Outline>
        options={outlines}
        value={outline}
        onChange={(next) => onChange(next === 'l' ? 'l-left' : next)}
      />
      {outline === 'l' ? (
        <SegmentedControl<FootprintShape> options={sides} value={value} onChange={onChange} />
      ) : null}
      {outline === 'round' ? (
        <AppText variant="caption" muted>
          A circle when width and depth are the same, an oval otherwise.
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
});
