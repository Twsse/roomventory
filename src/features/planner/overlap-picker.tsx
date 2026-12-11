import { StyleSheet, View } from 'react-native';

import { overlapFlags, overlapOf, type Overlap } from '@/domain/planner';
import { AppText, SegmentedControl, spacing } from '@/ui';

const options = [
  { value: 'none', label: 'No' },
  { value: 'under', label: 'Under' },
  { value: 'top', label: 'On top' },
  { value: 'floor', label: 'Floor' },
] as const;

const descriptions: Record<Overlap, string> = {
  none: 'Flagged when it overlaps other pieces.',
  under:
    'Slides under other pieces, like a chair under a table. Drawn underneath and never flagged.',
  top: 'Sits on other pieces, like a lamp or plant on a table. Drawn over them and never flagged.',
  floor: 'For rugs and mats. Always drawn under every other piece, flat and without a shadow.',
};

type Value = { canOverlap: boolean; floorCovering: boolean; onTop: boolean };

/**
 * Whether a piece may overlap others, as one choice: not at all, sliding under (chairs),
 * sitting on top (a lamp on a table) or lying on the floor under everything (rugs). Each
 * piece decides for itself, so the piece it overlaps needs no setting.
 */
export function OverlapPicker({
  value,
  onChange,
}: {
  value: Value;
  onChange: (value: Value) => void;
}) {
  const overlap = overlapOf(value);
  return (
    <View style={styles.field}>
      <AppText variant="label">Overlap</AppText>
      <SegmentedControl<Overlap>
        options={options}
        value={overlap}
        onChange={(next) => onChange(overlapFlags(next))}
      />
      <AppText variant="caption" muted>
        {descriptions[overlap]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
});
