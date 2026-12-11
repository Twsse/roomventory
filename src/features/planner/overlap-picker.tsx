import { StyleSheet, View } from 'react-native';

import { AppText, SegmentedControl, spacing } from '@/ui';

type Overlap = 'none' | 'under' | 'floor';

const options = [
  { value: 'none', label: 'No' },
  { value: 'under', label: 'Slides under' },
  { value: 'floor', label: 'Floor covering' },
] as const;

const descriptions: Record<Overlap, string> = {
  none: 'Flagged when it overlaps other pieces.',
  under: 'For chairs that slide under a table. Drawn underneath and never flagged as overlapping.',
  floor: 'For rugs and mats. Always drawn under every other piece, see-through and flat.',
};

type Value = { canOverlap: boolean; floorCovering: boolean };

/**
 * Whether a piece may overlap others, as one choice: not at all, sliding under (chairs) or
 * lying on the floor under everything (rugs). A floor covering always can overlap.
 */
export function OverlapPicker({
  value,
  onChange,
}: {
  value: Value;
  onChange: (value: Value) => void;
}) {
  const overlap: Overlap = value.floorCovering ? 'floor' : value.canOverlap ? 'under' : 'none';
  return (
    <View style={styles.field}>
      <AppText variant="label">Overlap</AppText>
      <SegmentedControl<Overlap>
        options={options}
        value={overlap}
        onChange={(next) =>
          onChange({ canOverlap: next !== 'none', floorCovering: next === 'floor' })
        }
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
