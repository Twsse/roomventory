import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import type { LayoutPiece } from '@/db/layouts-repository';
import { layoutWarnings, openingAt, severityByPiece } from '@/domain/geometry';
import type { Opening } from '@/domain/openings';
import {
  clampToRoom,
  drawOrder,
  pieceAt,
  snapToGrid,
  type Point,
  type RoomSize,
} from '@/domain/planner';
import { spacing } from '@/ui';

import { planFrame, PlanDrawing, WALL_PX } from './plan-drawing';

type Props = {
  room: RoomSize;
  pieces: LayoutPiece[];
  openings: readonly Opening[];
  selectedId: number | null;
  selectedOpeningId: number | null;
  /** Grid spacing; also the snap step when `snap` is on. */
  grid: { stepMm: number; majorEvery: number };
  snap: boolean;
  /** Called with the tapped piece's id, or null when nothing was tapped. */
  onSelect: (id: number | null) => void;
  /** Called when a door or window (and no piece) was tapped. */
  onSelectOpening: (id: number) => void;
  /** Called once a drag ends, with the piece at its new position. */
  onMove: (piece: LayoutPiece) => void;
};

type Drag = { piece: LayoutPiece; position: Point };

const PADDING = spacing.lg;

/** Fingers are imprecise: a tap this many pixels from a door or window still selects it. */
const TOUCH_SLOP_PX = 20;

/**
 * Draws the room to scale with a grid; tap a piece to select it, drag it to move it. Tap a
 * door or window to select it.
 */
export function LayoutCanvas({
  room,
  pieces,
  openings,
  selectedId,
  selectedOpeningId,
  grid,
  snap,
  onSelect,
  onSelectOpening,
  onMove,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);

  const { scale, originX, originY, wallMm } = planFrame(room, size, PADDING, WALL_PX.editor);

  /** Where a drag that has moved by `translation` pixels puts the piece. */
  function dragTo(piece: LayoutPiece, translation: { translationX: number; translationY: number }) {
    const moved = {
      ...piece,
      xMm: piece.xMm + translation.translationX / scale,
      yMm: piece.yMm + translation.translationY / scale,
    };
    return clampToRoom(
      snap ? snapToGrid(moved, grid.stepMm) : { x: moved.xMm, y: moved.yMm },
      room,
    );
  }

  // Callbacks run on the JS thread, and the hook picks up new ones on each render.
  const pan = usePanGesture({
    runOnJS: true,
    maxPointers: 1,
    onBegin: (event) => {
      if (scale === 0) return;
      const point = { x: (event.x - originX) / scale, y: (event.y - originY) / scale };
      const piece = pieceAt(drawOrder(pieces), point);
      const opening = piece
        ? null
        : openingAt(openings, room, point, TOUCH_SLOP_PX / scale, wallMm);
      if (opening) onSelectOpening(opening.id);
      else onSelect(piece?.id ?? null);
      setDrag(piece ? { piece, position: { x: piece.xMm, y: piece.yMm } } : null);
    },
    onUpdate: (event) => {
      if (drag) setDrag({ piece: drag.piece, position: dragTo(drag.piece, event) });
    },
    onDeactivate: (event) => {
      if (!drag || event.canceled) return;
      const position = dragTo(drag.piece, event);
      if (position.x !== drag.piece.xMm || position.y !== drag.piece.yMm) {
        onMove({ ...drag.piece, xMm: position.x, yMm: position.y });
      }
    },
    onFinalize: () => setDrag(null),
  });

  // Checked against what's drawn, so problems show up live while dragging.
  const shown = drag
    ? pieces.map((piece) =>
        piece.id === drag.piece.id
          ? { ...piece, xMm: drag.position.x, yMm: drag.position.y }
          : piece,
      )
    : pieces;
  const severities = severityByPiece(layoutWarnings(shown, room, openings));

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  }

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.root} onLayout={onLayout} accessibilityLabel="Room plan">
        <PlanDrawing
          room={room}
          pieces={shown}
          openings={openings}
          selectedOpeningId={selectedOpeningId}
          size={size}
          padding={PADDING}
          wallPx={WALL_PX.editor}
          grid={grid}
          selectedId={selectedId}
          labels
          severities={severities}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
