import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { fitsInRoom } from '@/domain/geometry';
import type { RoomSize } from '@/domain/planner';
import { lengthHint, readLength, type UnitSystem } from '@/domain/units';
import { AppText, Button, CollapsibleCard, spacing, TextField, useTheme } from '@/ui';

type Props = {
  open: boolean;
  onToggle: () => void;
  units: UnitSystem;
  room: RoomSize;
  onAdd: (piece: {
    label: string;
    widthMm: number;
    depthMm: number;
    heightMm: number | null;
  }) => Promise<void>;
};

/** Adds an ad-hoc piece (not from the Furniture tab) by name, footprint and optional height. */
export function AddPieceForm({ open, onToggle, units, room, onAdd }: Props) {
  const colors = useTheme();
  const [label, setLabel] = useState('');
  const [width, setWidth] = useState('');
  const [depth, setDepth] = useState('');
  const [height, setHeight] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  const parsedWidth = readLength(width, null, units);
  const parsedDepth = readLength(depth, null, units);
  const parsedHeight = readLength(height, null, units);
  const tooBig =
    !!parsedWidth.mm &&
    !!parsedDepth.mm &&
    !fitsInRoom({ widthMm: parsedWidth.mm, depthMm: parsedDepth.mm }, room);
  // Optional: empty is fine, but anything typed must be a real length.
  const heightOk = parsedHeight.valid && parsedHeight.mm !== 0;
  const sizeError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && !p.mm ? 'Enter a size' : null;

  async function add() {
    if (label.trim() === '' || !parsedWidth.mm || !parsedDepth.mm || !heightOk) {
      setShowErrors(true);
      return;
    }
    await onAdd({
      label: label.trim(),
      widthMm: parsedWidth.mm,
      depthMm: parsedDepth.mm,
      heightMm: parsedHeight.mm || null,
    });
    setLabel('');
    setWidth('');
    setDepth('');
    setHeight('');
    setShowErrors(false);
  }

  return (
    <CollapsibleCard title="Add a one-off piece" open={open} onToggle={onToggle}>
      <TextField
        label="Name"
        placeholder="e.g. Sofa"
        value={label}
        onChangeText={setLabel}
        error={showErrors && label.trim() === '' ? 'Give it a name' : null}
      />
      <View style={styles.row}>
        <TextField
          containerStyle={styles.grow}
          label="Width"
          value={width}
          onChangeText={setWidth}
          error={sizeError(parsedWidth)}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          containerStyle={styles.grow}
          label="Depth"
          value={depth}
          onChangeText={setDepth}
          error={sizeError(parsedDepth)}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          containerStyle={styles.grow}
          label="Height"
          placeholder="Optional"
          value={height}
          onChangeText={setHeight}
          error={showErrors && !heightOk ? 'Not a valid length' : null}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      <View style={styles.footer}>
        <AppText
          variant="caption"
          muted={!tooBig}
          style={[styles.grow, tooBig && { color: colors.warning }]}>
          {tooBig ? "Doesn't fit in this room either way round" : lengthHint(units)}
        </AppText>
        <Button label="Add to layout" onPress={add} />
      </View>
    </CollapsibleCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
});
