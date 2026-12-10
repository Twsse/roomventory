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
  normalizeRotation,
  pieceBounds,
  type Point,
  type RoomSize,
} from '@/domain/planner';
import { formatDimensions, lengthText, readLength, type UnitSystem } from '@/domain/units';
import { AppText, Button, Card, ChipSelect, IconButton, spacing, TextField } from '@/ui';

type Props = {
  fixture: Fixture;
  room: RoomSize;
  units: UnitSystem;
  onChange: (fixture: Fixture) => void;
  onDelete: () => void;
  /** Adds a copy next to it, e.g. for the next stretch of counter. */
  onDuplicate: () => void;
  onClose: () => void;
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
  fixture,
  room,
  units,
  onChange,
  onDelete,
  onDuplicate,
  onClose,
}: Props) {
  const bounds = pieceBounds(fixture);
  const left = Math.round(bounds.left);
  const top = Math.round(bounds.top);

  const [label, setLabel] = useState(fixture.label ?? '');
  const [width, setWidth] = useState(lengthText(fixture.widthMm, units));
  const [depth, setDepth] = useState(lengthText(fixture.depthMm, units));
  const [fromLeft, setFromLeft] = useState(lengthText(left, units));
  const [fromTop, setFromTop] = useState(lengthText(top, units));
  const [showErrors, setShowErrors] = useState(false);

  const parsed = {
    width: readLength(width, fixture.widthMm, units),
    depth: readLength(depth, fixture.depthMm, units),
    left: readLength(fromLeft, left, units),
    top: readLength(fromTop, top, units),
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

  function apply() {
    const { width: w, depth: d, left: l, top: t } = parsed;
    if (!w.mm || !d.mm || l.mm === null || t.mm === null) {
      setShowErrors(true);
      return;
    }
    const resized = {
      ...fixture,
      label: label.trim() || null,
      widthMm: w.mm,
      depthMm: d.mm,
    };
    commit({ ...resized, ...at(centreForEdges(resized, l.mm, t.mm)) });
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
        <View style={styles.grow}>
          <Button label="↺ 90°" variant="secondary" onPress={() => turn(-90)} />
        </View>
        <View style={styles.grow}>
          <Button label="↻ 90°" variant="secondary" onPress={() => turn(90)} />
        </View>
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
