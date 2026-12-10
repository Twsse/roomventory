import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LayoutPiece } from '@/db/layouts-repository';
import {
  centreForEdges,
  clampToRoom,
  isLShaped,
  lExtra,
  centreAtDistances,
  distancesFrom,
  normalizeRotation,
  type MeasureFrom,
  pieceBounds,
  type RoomSize,
} from '@/domain/planner';
import type { StackMove } from '@/domain/stacking';
import {
  formatDimensions,
  formatLength,
  lengthText,
  readLength,
  type UnitSystem,
} from '@/domain/units';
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

import { PositionFields } from './position-fields';
import { ShapePicker } from './shape-picker';

type Props = {
  piece: LayoutPiece;
  room: RoomSize;
  units: UnitSystem;
  onChange: (piece: LayoutPiece) => void;
  onDelete: () => void;
  /** Adds a copy of the piece next to it (same furniture, if it's linked). */
  onDuplicate: () => void;
  onClose: () => void;
  /** Which walls the position fields measure from; shared by all editors. */
  measureFrom: MeasureFrom;
  onMeasureFromChange: (from: MeasureFrom) => void;
  /** Opens the furniture a linked piece was placed from. */
  onEditItem: (itemId: number) => void;
  /** Turns a one-off piece into furniture. */
  onSaveToFurniture: () => void;
  /** Which ways the piece can move in the stacking order (over or under others). */
  stackMoves: Record<StackMove, boolean>;
  onRestack: (move: StackMove) => void;
};

const stackButtons: { label: string; move: StackMove }[] = [
  { label: 'To back', move: 'back' },
  { label: 'Backward', move: 'backward' },
  { label: 'Forward', move: 'forward' },
  { label: 'To front', move: 'front' },
];

/** Quick turns, shared with the fixture editor. */
export const turns = [
  { label: '↺ 90°', delta: -90 },
  { label: '↺ 15°', delta: -15 },
  { label: '↻ 15°', delta: 15 },
  { label: '↻ 90°', delta: 90 },
];

export function parseDegrees(text: string): number | null {
  const value = Number(text.trim().replace(',', '.').replace('°', ''));
  return text.trim() !== '' && Number.isFinite(value) ? value : null;
}

/**
 * Controls for the selected piece: quick turns, and exact size, position and rotation.
 * Mount it with a `key` that changes with the piece, so the fields follow drags.
 */
export function PieceEditor({
  measureFrom,
  onMeasureFromChange,
  piece,
  room,
  units,
  onChange,
  onDelete,
  onDuplicate,
  onClose,
  onEditItem,
  onSaveToFurniture,
  stackMoves,
  onRestack,
}: Props) {
  const itemId = piece.itemId;
  const bounds = pieceBounds(piece);

  const [label, setLabel] = useState(piece.label);
  const [width, setWidth] = useState(lengthText(piece.widthMm, units));
  const [depth, setDepth] = useState(lengthText(piece.depthMm, units));
  const [height, setHeight] = useState(lengthText(piece.heightMm, units));
  const distances = distancesFrom(piece, room, measureFrom);
  const [fromX, setFromX] = useState(lengthText(distances.x, units));
  const [fromY, setFromY] = useState(lengthText(distances.y, units));
  const [rotation, setRotation] = useState(String(piece.rotationDeg));
  const [extraWidth, setExtraWidth] = useState(lengthText(piece.extraWidthMm, units));
  const [extraDepth, setExtraDepth] = useState(lengthText(piece.extraDepthMm, units));
  const [showErrors, setShowErrors] = useState(false);

  const parsed = {
    width: readLength(width, piece.widthMm, units),
    depth: readLength(depth, piece.depthMm, units),
    height: readLength(height, piece.heightMm, units),
    left: readLength(fromX, distances.x, units),
    top: readLength(fromY, distances.y, units),
    extraWidth: readLength(extraWidth, piece.extraWidthMm, units),
    extraDepth: readLength(extraDepth, piece.extraDepthMm, units),
  };
  const isL = isLShaped(piece);
  const extra = lExtra(piece);
  // Empty means the default size; anything else must be a real length.
  const extraError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && (!p.valid || p.mm === 0) ? 'Enter a size' : null;
  const degrees = parseDegrees(rotation);
  const sizeError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && (!p.valid || !p.mm) ? 'Enter a size' : null;
  const positionError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && (!p.valid || p.mm === null) ? 'Enter a distance' : null;

  /** Changes the shape, keeping the piece's top-left corner where it is. */
  function reshape(shape: LayoutPiece['shape']) {
    const next = { ...piece, shape };
    const centre = clampToRoom(centreForEdges(next, bounds.left, bounds.top), room);
    onChange({ ...next, xMm: centre.x, yMm: centre.y });
  }

  function turn(delta: number) {
    onChange({ ...piece, rotationDeg: normalizeRotation(piece.rotationDeg + delta) });
  }

  /** Switches a position field to the other wall, showing the distance from that one. */
  function changeMeasureFrom(next: MeasureFrom) {
    onMeasureFromChange(next);
    const now = distancesFrom(piece, room, next);
    if (next.x !== measureFrom.x) setFromX(lengthText(now.x, units));
    if (next.y !== measureFrom.y) setFromY(lengthText(now.y, units));
  }

  function apply() {
    const { width: w, depth: d, left: l, top: t, extraWidth: ew, extraDepth: ed } = parsed;
    if (
      label.trim() === '' ||
      (isL && [ew, ed].some((p) => !p.valid || p.mm === 0)) ||
      !w.mm ||
      !d.mm ||
      (itemId === null && (!parsed.height.valid || parsed.height.mm === 0)) ||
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
      // Linked pieces take their height from the furniture.
      heightMm: itemId === null ? parsed.height.mm : piece.heightMm,
      rotationDeg: normalizeRotation(degrees),
      extraWidthMm: isL ? ew.mm : piece.extraWidthMm,
      extraDepthMm: isL ? ed.mm : piece.extraDepthMm,
    };
    const centre = clampToRoom(centreAtDistances(resized, room, measureFrom, l.mm, t.mm), room);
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
            {formatDimensions(piece.widthMm, piece.depthMm, units)}
            {isL ? ` + ${formatDimensions(extra.widthMm, extra.depthMm, units)}` : ''}
            {piece.heightMm ? ` · ${formatLength(piece.heightMm, units)} high` : ''} ·{' '}
            {piece.rotationDeg}°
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
      <ShapePicker value={piece.shape} onChange={reshape} />
      {isL ? (
        <>
          <View style={styles.row}>
            <TextField
              containerStyle={styles.grow}
              label="Extra part width"
              placeholder={formatLength(extra.widthMm, units)}
              value={extraWidth}
              onChangeText={setExtraWidth}
              error={extraError(parsed.extraWidth)}
              keyboardType="numbers-and-punctuation"
            />
            <TextField
              containerStyle={styles.grow}
              label="Extra part depth"
              placeholder={formatLength(extra.depthMm, units)}
              value={extraDepth}
              onChangeText={setExtraDepth}
              error={extraError(parsed.extraDepth)}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <AppText variant="caption" muted>
            The part sticking out from the front, like a chaise. Press Apply after changing it.
          </AppText>
        </>
      ) : null}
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
            <TextField
              containerStyle={styles.grow}
              label="Height"
              placeholder="Optional"
              value={height}
              onChangeText={setHeight}
              error={
                showErrors && (!parsed.height.valid || parsed.height.mm === 0)
                  ? 'Not a valid length'
                  : null
              }
              keyboardType="numbers-and-punctuation"
            />
          </View>
        </>
      ) : (
        // Name and size come from the furniture item, so layouts stay in sync with it.
        <View style={styles.linked}>
          <AppText variant="caption" muted style={styles.grow}>
            From your furniture: name, size and height are edited there.
            {piece.heightMm ? '' : ' Add a height there to shade it by height.'} Shape and overlap
            changes here apply to it in every layout.
          </AppText>
          <Button label="Edit furniture" variant="secondary" onPress={() => onEditItem(itemId)} />
        </View>
      )}
      <ToggleRow
        label="Can overlap other pieces"
        description="For chairs that slide under a table. Drawn underneath and never flagged as overlapping."
        value={piece.canOverlap}
        onValueChange={(canOverlap) =>
          onChange({ ...piece, canOverlap, floorCovering: canOverlap && piece.floorCovering })
        }
      />
      <ToggleRow
        label="Floor covering"
        description="For rugs and mats. Always drawn under every other piece, and can overlap them."
        value={piece.floorCovering}
        onValueChange={(floorCovering) =>
          onChange({ ...piece, floorCovering, canOverlap: floorCovering || piece.canOverlap })
        }
      />
      <View style={styles.field}>
        <AppText variant="label">Stacking</AppText>
        <View style={styles.row}>
          {stackButtons.map(({ label: stackLabel, move }) => (
            <View key={move} style={styles.grow}>
              <Button
                label={stackLabel}
                variant="secondary"
                disabled={!stackMoves[move]}
                onPress={() => onRestack(move)}
              />
            </View>
          ))}
        </View>
        <AppText variant="caption" muted>
          Moves it over or under the pieces it overlaps
          {piece.floorCovering ? ' (other rugs and mats only)' : ''}.
        </AppText>
      </View>
      <PositionFields
        measureFrom={measureFrom}
        onChangeMeasureFrom={changeMeasureFrom}
        x={fromX}
        y={fromY}
        onChangeX={setFromX}
        onChangeY={setFromY}
        xError={positionError(parsed.left)}
        yError={positionError(parsed.top)}
      />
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
