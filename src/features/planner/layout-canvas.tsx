import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import type { LayoutPiece } from '@/db/layouts-repository';
import { layoutWarnings, severityByPiece } from '@/domain/geometry';
import { clampToRoom, pieceAt, snapToGrid, type Point, type RoomSize } from '@/domain/planner';
import { spacing } from '@/ui';

import { planFrame, PlanDrawing } from './plan-drawing';

type Props = {
  room: RoomSize;
  pieces: LayoutPiece[];
  selectedId: number | null;
  /** Grid spacing; also the snap step when `snap` is on. */
  grid: { stepMm: number; majorEvery: number };
  snap: boolean;
  onSelect: (id: number | null) => void;
  /** Called once a drag ends, with the piece at its new position. */
  onMove: (piece: LayoutPiece) => void;
};

type Drag = { piece: LayoutPiece; position: Point };

const PADDING = spacing.lg;

/** Draws the room to scale with a grid; tap a piece to select it, drag it to move it. */
export function LayoutCanvas({ room, pieces, selectedId, grid, snap, onSelect, onMove }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);

  const { scale, originX, originY } = planFrame(room, size, PADDING);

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
      const piece = pieceAt(pieces, point);
      onSelect(piece?.id ?? null);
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
  const severities = severityByPiece(layoutWarnings(shown, room));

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
          size={size}
          padding={PADDING}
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
