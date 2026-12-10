import { StyleSheet, View } from 'react-native';

import type { MeasureFrom } from '@/domain/planner';
import { SegmentedControl, spacing, TextField } from '@/ui';

const sides = [
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
] as const;

const ends = [
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
] as const;

type Props = {
  measureFrom: MeasureFrom;
  onChangeMeasureFrom: (from: MeasureFrom) => void;
  x: string;
  y: string;
  onChangeX: (text: string) => void;
  onChangeY: (text: string) => void;
  xError: string | null;
  yError: string | null;
};

/**
 * A piece's or fixture's position as distances from two walls; each column picks its wall
 * (left or right, top or bottom), so a piece near any corner is measured from its own walls.
 */
export function PositionFields({
  measureFrom,
  onChangeMeasureFrom,
  x,
  y,
  onChangeX,
  onChangeY,
  xError,
  yError,
}: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.column}>
        <SegmentedControl
          options={sides}
          value={measureFrom.x}
          onChange={(side) => onChangeMeasureFrom({ ...measureFrom, x: side })}
        />
        <TextField
          label={`From ${measureFrom.x} wall`}
          value={x}
          onChangeText={onChangeX}
          error={xError}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      <View style={styles.column}>
        <SegmentedControl
          options={ends}
          value={measureFrom.y}
          onChange={(end) => onChangeMeasureFrom({ ...measureFrom, y: end })}
        />
        <TextField
          label={`From ${measureFrom.y} wall`}
          value={y}
          onChangeText={onChangeY}
          error={yError}
          keyboardType="numbers-and-punctuation"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  column: { flex: 1, gap: spacing.xs },
});
