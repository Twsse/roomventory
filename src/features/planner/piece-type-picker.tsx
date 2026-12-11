import { StyleSheet, View } from 'react-native';

import {
  guessPieceType,
  PIECE_TYPE_LABELS,
  PIECE_TYPES,
  type PieceType,
} from '@/domain/piece-types';
import { AppText, ChipSelect, spacing } from '@/ui';

/**
 * Picks how a piece is drawn in layouts. "Auto" (null) guesses the type from the name and
 * shows the guess, so a renamed piece follows along.
 */
export function PieceTypePicker({
  value,
  name,
  onChange,
}: {
  value: PieceType | null;
  name: string;
  onChange: (type: PieceType | null) => void;
}) {
  const options = [
    { value: null, label: `Auto (${PIECE_TYPE_LABELS[guessPieceType(name)]})` },
    ...PIECE_TYPES.map((type) => ({ value: type, label: PIECE_TYPE_LABELS[type] })),
  ];
  return (
    <View style={styles.field}>
      <AppText variant="label">Type</AppText>
      <ChipSelect<PieceType | null> options={options} value={value} onChange={onChange} />
      <AppText variant="caption" muted>
        Only changes how it&apos;s drawn in layouts: corners, fill and a back band for seating and
        beds.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
});
