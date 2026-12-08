import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LayoutPiece } from '@/db/layouts-repository';
import {
  centreForEdges,
  clampToRoom,
  normalizeRotation,
  pieceBounds,
  type RoomSize,
} from '@/domain/planner';
import { formatDimensions, lengthText, readLength, type UnitSystem } from '@/domain/units';
import {
  AccentPicker,
  AppText,
  Button,
  Card,
  IconButton,
  spacing,
  TextField,
  ToggleRow,
} from '@/ui';

type Props = {
  piece: LayoutPiece;
  room: RoomSize;
  units: UnitSystem;
  onChange: (piece: LayoutPiece) => void;
  onDelete: () => void;
  /** Adds a copy of the piece next to it (same furniture, if it's linked). */
  onDuplicate: () => void;
  onClose: () => void;
  /** Opens the furniture a linked piece was placed from. */
  onEditItem: (itemId: number) => void;
  /** Turns a one-off piece into furniture. */
  onSaveToFurniture: () => void;
};

const turns = [
  { label: '↺ 90°', delta: -90 },
  { label: '↺ 15°', delta: -15 },
  { label: '↻ 15°', delta: 15 },
  { label: '↻ 90°', delta: 90 },
];

function parseDegrees(text: string): number | null {
  const value = Number(text.trim().replace(',', '.').replace('°', ''));
  return text.trim() !== '' && Number.isFinite(value) ? value : null;
}

/**
 * Controls for the selected piece: quick turns, and exact size, position and rotation.
 * Mount it with a `key` that changes with the piece, so the fields follow drags.
 */
export function PieceEditor({
  piece,
  room,
  units,
  onChange,
  onDelete,
  onDuplicate,
  onClose,
  onEditItem,
  onSaveToFurniture,
}: Props) {
  const itemId = piece.itemId;
  const bounds = pieceBounds(piece);
  const left = Math.round(bounds.left);
  const top = Math.round(bounds.top);

  const [label, setLabel] = useState(piece.label);
  const [width, setWidth] = useState(lengthText(piece.widthMm, units));
  const [depth, setDepth] = useState(lengthText(piece.depthMm, units));
  const [fromLeft, setFromLeft] = useState(lengthText(left, units));
  const [fromTop, setFromTop] = useState(lengthText(top, units));
  const [rotation, setRotation] = useState(String(piece.rotationDeg));
  const [showErrors, setShowErrors] = useState(false);

  const parsed = {
    width: readLength(width, piece.widthMm, units),
    depth: readLength(depth, piece.depthMm, units),
    left: readLength(fromLeft, left, units),
    top: readLength(fromTop, top, units),
  };
  const degrees = parseDegrees(rotation);
  const sizeError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && (!p.valid || !p.mm) ? 'Enter a size' : null;
  const positionError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && (!p.valid || p.mm === null) ? 'Enter a distance' : null;

  function turn(delta: number) {
    onChange({ ...piece, rotationDeg: normalizeRotation(piece.rotationDeg + delta) });
  }

  function apply() {
    const { width: w, depth: d, left: l, top: t } = parsed;
    if (
      label.trim() === '' ||
      !w.mm ||
      !d.mm ||
      l.mm === null ||
      t.mm === null ||
      degrees === null
    ) {
      setShowErrors(true);
      return;
    }
    const resized = {
      ...piece,
      label: label.trim(),
      widthMm: w.mm,
      depthMm: d.mm,
      rotationDeg: normalizeRotation(degrees),
    };
    const centre = clampToRoom(centreForEdges(resized, l.mm, t.mm), room);
    onChange({ ...resized, xMm: centre.x, yMm: centre.y });
  }

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.grow}>
          <AppText variant="heading" numberOfLines={1}>
            {piece.label}
          </AppText>
          <AppText variant="caption" muted>
            {formatDimensions(piece.widthMm, piece.depthMm, units)} · {piece.rotationDeg}°
          </AppText>
        </View>
        <IconButton icon="close" label="Deselect" onPress={onClose} />
      </View>
      <View style={styles.row}>
        {turns.map(({ label: turnLabel, delta }) => (
          <View key={delta} style={styles.grow}>
            <Button label={turnLabel} variant="secondary" onPress={() => turn(delta)} />
          </View>
        ))}
      </View>
      <View style={styles.field}>
        <AppText variant="label">Colour</AppText>
        <AccentPicker
          value={piece.color}
          onChange={(color) => onChange({ ...piece, color })}
          onClear={() => onChange({ ...piece, color: null })}
          clearLabel="Default colour"
        />
      </View>
      {itemId === null ? (
        <>
          <AppText variant="caption" muted>
            One-off piece (dashed outline). Save it to Furniture to keep it in your inventory.
          </AppText>
          <TextField
            label="Name"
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
              error={sizeError(parsed.width)}
              keyboardType="numbers-and-punctuation"
            />
            <TextField
              containerStyle={styles.grow}
              label="Depth"
              value={depth}
              onChangeText={setDepth}
              error={sizeError(parsed.depth)}
              keyboardType="numbers-and-punctuation"
            />
          </View>
        </>
      ) : (
        // Name and size come from the furniture item, so layouts stay in sync with it.
        <View style={styles.linked}>
          <AppText variant="caption" muted style={styles.grow}>
            From your furniture. Change its name or size there and every layout follows.
          </AppText>
          <Button label="Edit furniture" variant="secondary" onPress={() => onEditItem(itemId)} />
        </View>
      )}
      <ToggleRow
        label="Can overlap other pieces"
        description={
          itemId === null
            ? 'For rugs, or chairs that slide under a table. Drawn underneath and never flagged as overlapping.'
            : 'For rugs, or chairs that slide under a table. Changes this furniture in every layout.'
        }
        value={piece.canOverlap}
        onValueChange={(canOverlap) => onChange({ ...piece, canOverlap })}
      />
      <View style={styles.row}>
        <TextField
          containerStyle={styles.grow}
          label="From left wall"
          value={fromLeft}
          onChangeText={setFromLeft}
          error={positionError(parsed.left)}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          containerStyle={styles.grow}
          label="From top wall"
          value={fromTop}
          onChangeText={setFromTop}
          error={positionError(parsed.top)}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      <TextField
        label="Rotation (°)"
        hint="Clockwise; 0° faces the bottom wall"
        value={rotation}
        onChangeText={setRotation}
        error={showErrors && degrees === null ? 'Enter an angle' : null}
        keyboardType="numbers-and-punctuation"
      />
      <View style={styles.actions}>
        <View style={styles.actionGroup}>
          <Button label="Remove" variant="danger" onPress={onDelete} />
          <Button label="Duplicate" variant="secondary" onPress={onDuplicate} />
        </View>
        <View style={styles.actionGroup}>
          {itemId === null ? (
            <Button label="Save to Furniture" variant="secondary" onPress={onSaveToFurniture} />
          ) : null}
          <Button label="Apply" onPress={apply} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  grow: { flex: 1 },
  field: { gap: spacing.xs },
  linked: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  actionGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
