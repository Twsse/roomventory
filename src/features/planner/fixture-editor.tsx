import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  againstWall,
  FIXTURE_DEFAULTS,
  FIXTURE_KINDS,
  fixtureName,
  keepInRoom,
  type Fixture,
  type FixtureKind,
} from '@/domain/fixtures';
import type { Wall } from '@/domain/openings';
import {
  centreForEdges,
  centreAtDistances,
  distancesFrom,
  normalizeRotation,
  type MeasureFrom,
  pieceBounds,
  type Point,
  type RoomSize,
} from '@/domain/planner';
import { formatDimensions, lengthText, readLength, type UnitSystem } from '@/domain/units';
import { AppText, Button, Card, ChipSelect, IconButton, spacing, TextField } from '@/ui';

import { parseDegrees, turns } from './piece-editor';
import { PositionFields } from './position-fields';

type Props = {
  fixture: Fixture;
  room: RoomSize;
  units: UnitSystem;
  onChange: (fixture: Fixture) => void;
  onDelete: () => void;
  /** Adds a copy next to it, e.g. for the next stretch of counter. */
  onDuplicate: () => void;
  onClose: () => void;
  /** Which walls the position fields measure from; shared by all editors. */
  measureFrom: MeasureFrom;
  onMeasureFromChange: (from: MeasureFrom) => void;
};

const kindOptions = FIXTURE_KINDS.map((kind) => ({
  value: kind,
  label: FIXTURE_DEFAULTS[kind].name,
}));

const walls: { wall: Wall; label: string }[] = [
  { wall: 'top', label: 'Top' },
  { wall: 'right', label: 'Right' },
  { wall: 'bottom', label: 'Bottom' },
  { wall: 'left', label: 'Left' },
];

function at(point: Point): { xMm: number; yMm: number } {
  return { xMm: point.x, yMm: point.y };
}

/**
 * Controls for the selected fixture: kind, name, size, position and which wall it backs
 * onto. Fixtures belong to the room, so changes show in all its layouts. Mount it with a
 * `key` that changes with the fixture, so the fields follow drags.
 */
export function FixtureEditor({
  measureFrom,
  onMeasureFromChange,
  fixture,
  room,
  units,
  onChange,
  onDelete,
  onDuplicate,
  onClose,
}: Props) {
  const bounds = pieceBounds(fixture);

  const [label, setLabel] = useState(fixture.label ?? '');
  const [width, setWidth] = useState(lengthText(fixture.widthMm, units));
  const [depth, setDepth] = useState(lengthText(fixture.depthMm, units));
  const distances = distancesFrom(fixture, room, measureFrom);
  const [fromX, setFromX] = useState(lengthText(distances.x, units));
  const [fromY, setFromY] = useState(lengthText(distances.y, units));
  const [rotation, setRotation] = useState(String(fixture.rotationDeg));
  const [showErrors, setShowErrors] = useState(false);
  const degrees = parseDegrees(rotation);

  const parsed = {
    width: readLength(width, fixture.widthMm, units),
    depth: readLength(depth, fixture.depthMm, units),
    left: readLength(fromX, distances.x, units),
    top: readLength(fromY, distances.y, units),
  };
  const sizeError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && (!p.valid || !p.mm) ? 'Enter a size' : null;
  const positionError = (p: { mm: number | null; valid: boolean }) =>
    showErrors && (!p.valid || p.mm === null) ? 'Enter a distance' : null;

  /** Saves the change, nudged back inside the room if it now sticks out. */
  function commit(next: Fixture) {
    onChange({ ...next, ...at(keepInRoom(next, room)) });
  }

  /** A new kind takes its typical size, unless this one was already resized. */
  function changeKind(kind: FixtureKind) {
    const old = FIXTURE_DEFAULTS[fixture.kind];
    const untouched = fixture.widthMm === old.widthMm && fixture.depthMm === old.depthMm;
    const size = untouched ? FIXTURE_DEFAULTS[kind] : fixture;
    const next = { ...fixture, kind, widthMm: size.widthMm, depthMm: size.depthMm };
    // Keep the corner nearest the top-left where it is, so it stays against its walls.
    commit({ ...next, ...at(centreForEdges(next, bounds.left, bounds.top)) });
  }

  function turn(delta: number) {
    commit({ ...fixture, rotationDeg: normalizeRotation(fixture.rotationDeg + delta) });
  }

  /** Switches a position field to the other wall, showing the distance from that one. */
  function changeMeasureFrom(next: MeasureFrom) {
    onMeasureFromChange(next);
    const now = distancesFrom(fixture, room, next);
    if (next.x !== measureFrom.x) setFromX(lengthText(now.x, units));
    if (next.y !== measureFrom.y) setFromY(lengthText(now.y, units));
  }

  function apply() {
    const { width: w, depth: d, left: l, top: t } = parsed;
    if (!w.mm || !d.mm || l.mm === null || t.mm === null || degrees === null) {
      setShowErrors(true);
      return;
    }
    const resized = {
      ...fixture,
      label: label.trim() || null,
      widthMm: w.mm,
      depthMm: d.mm,
      rotationDeg: normalizeRotation(degrees),
    };
    commit({ ...resized, ...at(centreAtDistances(resized, room, measureFrom, l.mm, t.mm)) });
  }

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.grow}>
          <AppText variant="heading" numberOfLines={1}>
            {fixtureName(fixture)}
          </AppText>
          <AppText variant="caption" muted>
            {formatDimensions(fixture.widthMm, fixture.depthMm, units)} · Part of the room, so it
            shows in every layout of it.
          </AppText>
        </View>
        <IconButton icon="close" label="Deselect" onPress={onClose} />
      </View>
      <ChipSelect<FixtureKind> options={kindOptions} value={fixture.kind} onChange={changeKind} />
      <View style={styles.field}>
        <AppText variant="label">Put against wall</AppText>
        <View style={styles.row}>
          {walls.map(({ wall, label: wallLabel }) => (
            <View key={wall} style={styles.grow}>
              <Button
                label={wallLabel}
                variant="secondary"
                onPress={() => onChange(againstWall(fixture, wall, room))}
              />
            </View>
          ))}
        </View>
        <AppText variant="caption" muted>
          Turns it to face into the room, flush with that wall. Dragging near a wall snaps to it
          too.
        </AppText>
      </View>
      <View style={styles.row}>
        {turns.map(({ label: turnLabel, delta }) => (
          <View key={delta} style={styles.grow}>
            <Button label={turnLabel} variant="secondary" onPress={() => turn(delta)} />
          </View>
        ))}
      </View>
      <TextField
        label="Name (optional)"
        placeholder={FIXTURE_DEFAULTS[fixture.kind].name}
        value={label}
        onChangeText={setLabel}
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
        hint="Clockwise; 0° backs onto the top wall"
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
        <Button label="Apply" onPress={apply} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  grow: { flex: 1 },
  field: { gap: spacing.xs },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  actionGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
