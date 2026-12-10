import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import type { LayoutPiece } from '@/db/layouts-repository';
import { fixtureDrawOrder, keepInRoom, snapToWalls, type Fixture } from '@/domain/fixtures';
import { layoutWarnings, openingAt, severityByFixture, severityByPiece } from '@/domain/geometry';
import type { Opening } from '@/domain/openings';
import {
  clampToRoom,
  drawOrder,
  pieceAt,
  snapFromWalls,
  type PieceGeometry,
  type Point,
  type RoomSize,
} from '@/domain/planner';
import type { FloorKind } from '@/domain/floors';
import type { UnitSystem } from '@/domain/units';
import { spacing } from '@/ui';

import { planFrame, PlanDrawing, WALL_PX } from './plan-drawing';

type Props = {
  room: RoomSize;
  floor: FloorKind;
  /** For the dimension lines shown while dragging. */
  units: UnitSystem;
  pieces: LayoutPiece[];
  openings: readonly Opening[];
  fixtures: readonly Fixture[];
  selectedId: number | null;
  selectedOpeningId: number | null;
  selectedFixtureId: number | null;
  /** Grid lines, and the snap step used when `snap` is on. */
  grid: { stepMm: number; majorEvery: number; snapMm: number };
  snap: boolean;
  /** Called with the tapped piece's id, or null when nothing was tapped. */
  onSelect: (id: number | null) => void;
  /** Called when a door or window (and no piece) was tapped. */
  onSelectOpening: (id: number) => void;
  /** Called when a fixture (and no piece) was tapped. */
  onSelectFixture: (id: number) => void;
  /** Called once a drag ends, with the piece at its new position. */
  onMove: (piece: LayoutPiece) => void;
  /** Called once a fixture drag ends, with the fixture at its new position. */
  onMoveFixture: (fixture: Fixture) => void;
};

/** `moved` turns true once the finger moves, so a plain tap shows no dimension lines. */
type Drag =
  | { type: 'piece'; piece: LayoutPiece; position: Point; moved: boolean }
  | { type: 'fixture'; fixture: Fixture; position: Point; moved: boolean };

const PADDING = spacing.lg;

/** Fingers are imprecise: a tap this many pixels from a door or window still selects it. */
const TOUCH_SLOP_PX = 20;

/** A fixture dragged this close to a wall (on screen) snaps flush against it. */
const WALL_SNAP_PX = 12;

/**
 * Draws the room to scale with a grid; tap a piece or fixture to select it, drag it to move
 * it (its distances to the nearest walls show while dragging). Tap a door or window to
 * select it.
 */
export function LayoutCanvas({
  room,
  floor,
  units,
  pieces,
  openings,
  fixtures,
  selectedId,
  selectedOpeningId,
  selectedFixtureId,
  grid,
  snap,
  onSelect,
  onSelectOpening,
  onSelectFixture,
  onMove,
  onMoveFixture,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);

  const { scale, originX, originY, wallMm } = planFrame(room, size, PADDING, WALL_PX.editor);

  type Translation = { translationX: number; translationY: number };

  function moved<T extends PieceGeometry>(shape: T, translation: Translation): T {
    return {
      ...shape,
      xMm: shape.xMm + translation.translationX / scale,
      yMm: shape.yMm + translation.translationY / scale,
    };
  }

  /** Where a drag that has moved by `translation` pixels puts the piece. */
  function dragTo(piece: LayoutPiece, translation: Translation) {
    const next = moved(piece, translation);
    return clampToRoom(
      snap ? snapFromWalls(next, grid.snapMm, room) : { x: next.xMm, y: next.yMm },
      room,
    );
  }

  /** Same for a fixture, which stays wholly inside the room and snaps flush to nearby walls. */
  function dragFixtureTo(fixture: Fixture, translation: Translation) {
    let next = moved(fixture, translation);
    if (snap) next = { ...next, ...at(snapFromWalls(next, grid.snapMm, room)) };
    next = { ...next, ...at(keepInRoom(next, room)) };
    return snapToWalls(next, room, WALL_SNAP_PX / scale);
  }

  function dragEnd(drag: Drag, translation: Translation): Point {
    return drag.type === 'piece'
      ? dragTo(drag.piece, translation)
      : dragFixtureTo(drag.fixture, translation);
  }

  // Callbacks run on the JS thread, and the hook picks up new ones on each render.
  const pan = usePanGesture({
    runOnJS: true,
    maxPointers: 1,
    onBegin: (event) => {
      if (scale === 0) return;
      const point = { x: (event.x - originX) / scale, y: (event.y - originY) / scale };
      // Furniture is on top, then fixtures, then doors and windows in the walls.
      const piece = pieceAt(drawOrder(pieces), point);
      const fixture = piece ? null : pieceAt(fixtureDrawOrder(fixtures), point);
      const opening =
        piece || fixture ? null : openingAt(openings, room, point, TOUCH_SLOP_PX / scale, wallMm);
      if (fixture) onSelectFixture(fixture.id);
      else if (opening) onSelectOpening(opening.id);
      else onSelect(piece?.id ?? null);
      setDrag(
        piece
          ? { type: 'piece', piece, position: { x: piece.xMm, y: piece.yMm }, moved: false }
          : fixture
            ? {
                type: 'fixture',
                fixture,
                position: { x: fixture.xMm, y: fixture.yMm },
                moved: false,
              }
            : null,
      );
    },
    onUpdate: (event) => {
      if (drag) setDrag({ ...drag, position: dragEnd(drag, event), moved: true });
    },
    onDeactivate: (event) => {
      if (!drag || event.canceled) return;
      const position = dragEnd(drag, event);
      const start = drag.type === 'piece' ? drag.piece : drag.fixture;
      if (position.x === start.xMm && position.y === start.yMm) return;
      if (drag.type === 'piece') onMove({ ...drag.piece, ...at(position) });
      else onMoveFixture({ ...drag.fixture, ...at(position) });
    },
    onFinalize: () => setDrag(null),
  });

  // Checked against what's drawn, so problems show up live while dragging.
  const shown =
    drag?.type === 'piece'
      ? pieces.map((piece) =>
          piece.id === drag.piece.id ? { ...piece, ...at(drag.position) } : piece,
        )
      : pieces;
  const shownFixtures =
    drag?.type === 'fixture'
      ? fixtures.map((f) => (f.id === drag.fixture.id ? { ...f, ...at(drag.position) } : f))
      : fixtures;
  const warnings = layoutWarnings(shown, room, openings, shownFixtures);
  const severities = severityByPiece(warnings);
  const fixtureSeverities = severityByFixture(warnings);

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  }

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.root} onLayout={onLayout} accessibilityLabel="Room plan">
        <PlanDrawing
          room={room}
          floor={floor}
          pieces={shown}
          openings={openings}
          fixtures={shownFixtures}
          selectedOpeningId={selectedOpeningId}
          selectedFixtureId={selectedFixtureId}
          size={size}
          padding={PADDING}
          wallPx={WALL_PX.editor}
          grid={grid}
          selectedId={selectedId}
          labels
          severities={severities}
          fixtureSeverities={fixtureSeverities}
          dimensions={
            drag?.moved
              ? {
                  piece: {
                    ...(drag.type === 'piece' ? drag.piece : drag.fixture),
                    ...at(drag.position),
                  },
                  units,
                }
              : null
          }
        />
      </View>
    </GestureDetector>
  );
}

function at(point: Point): { xMm: number; yMm: number } {
  return { xMm: point.x, yMm: point.y };
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
