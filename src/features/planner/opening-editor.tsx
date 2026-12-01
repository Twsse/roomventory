import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { fitToWall, wallLength, type Opening, type Wall } from '@/domain/openings';
import type { RoomSize } from '@/domain/planner';
import { formatLength, lengthText, readLength, type UnitSystem } from '@/domain/units';
import {
  AppText,
  Button,
  Card,
  IconButton,
  SegmentedControl,
  spacing,
  TextField,
  useTheme,
} from '@/ui';

type Props = {
  opening: Opening;
  room: RoomSize;
  units: UnitSystem;
  onChange: (opening: Opening) => void;
  onDelete: () => void;
  onClose: () => void;
};

const kinds = [
  { value: 'door', label: 'Door' },
  { value: 'window', label: 'Window' },
] as const;

const walls = [
  { value: 'top', label: 'Top' },
  { value: 'right', label: 'Right' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
] as const;

const swings = [
  { value: 'in', label: 'Into room' },
  { value: 'out', label: 'Outwards' },
] as const;

/** Walls along x are measured from their left corner, the others from their top corner. */
export function startCorner(wall: Wall): 'left' | 'top' {
  return wall === 'top' || wall === 'bottom' ? 'left' : 'top';
}

export function kindLabel(opening: Opening): string {
  return opening.kind === 'door' ? 'Door' : 'Window';
}

/**
 * Controls for the selected door or window. Doors and windows belong to the room, so
 * changes show in all its layouts. Mount it with a `key` that changes with the opening.
 */
export function OpeningEditor({ opening, room, units, onChange, onDelete, onClose }: Props) {
  const colors = useTheme();
  const corner = startCorner(opening.wall);
  const [offset, setOffset] = useState(lengthText(opening.offsetMm, units));
  const [width, setWidth] = useState(lengthText(opening.widthMm, units));
  const [showErrors, setShowErrors] = useState(false);

  const parsedOffset = readLength(offset, opening.offsetMm, units);
  const parsedWidth = readLength(width, opening.widthMm, units);
  const length = wallLength(opening.wall, room);
  const tooLong =
    parsedOffset.mm !== null && !!parsedWidth.mm && parsedOffset.mm + parsedWidth.mm > length;

  function change(patch: Partial<Opening>) {
    onChange(fitToWall({ ...opening, ...patch }, room));
  }

  function apply() {
    if (parsedOffset.mm === null || !parsedWidth.mm || tooLong) {
      setShowErrors(true);
      return;
    }
    change({ offsetMm: parsedOffset.mm, widthMm: parsedWidth.mm });
  }

  const hingeOptions = [
    { value: 'start', label: corner === 'left' ? 'Left' : 'Top' },
    { value: 'end', label: corner === 'left' ? 'Right' : 'Bottom' },
  ] as const;

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.grow}>
          <AppText variant="heading">{kindLabel(opening)}</AppText>
          <AppText variant="caption" muted>
            Part of the room, so it shows in every layout of it.
          </AppText>
        </View>
        <IconButton icon="close" label="Deselect" onPress={onClose} />
      </View>
      <SegmentedControl
        options={kinds}
        value={opening.kind}
        onChange={(kind) => change({ kind })}
      />
      <AppText variant="label">Wall</AppText>
      <SegmentedControl
        options={walls}
        value={opening.wall}
        onChange={(wall) => change({ wall })}
      />
      {opening.kind === 'door' ? (
        <>
          <AppText variant="label">Hinge</AppText>
          <SegmentedControl
            options={hingeOptions}
            value={opening.hinge}
            onChange={(hinge) => change({ hinge })}
          />
          <AppText variant="label">Opens</AppText>
          <SegmentedControl
            options={swings}
            value={opening.swing}
            onChange={(swing) => change({ swing })}
          />
        </>
      ) : null}
      <View style={styles.row}>
        <TextField
          containerStyle={styles.grow}
          label={`From ${corner} corner`}
          value={offset}
          onChangeText={setOffset}
          error={
            showErrors && (!parsedOffset.valid || parsedOffset.mm === null)
              ? 'Enter a distance'
              : null
          }
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          containerStyle={styles.grow}
          label="Width"
          value={width}
          onChangeText={setWidth}
          error={showErrors && (!parsedWidth.valid || !parsedWidth.mm) ? 'Enter a size' : null}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      {showErrors && tooLong ? (
        <AppText variant="caption" style={{ color: colors.danger }}>
          That runs past the corner; this wall is {formatLength(length, units)} long.
        </AppText>
      ) : null}
      <View style={styles.actions}>
        <Button label="Remove" variant="danger" onPress={onDelete} />
        <Button label="Apply" onPress={apply} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  grow: { flex: 1 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
});
