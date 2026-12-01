import { G, Line, Rect, Svg, Text as SvgText } from 'react-native-svg';

import type { LayoutPiece } from '@/db/layouts-repository';
import type { Severity } from '@/domain/geometry';
import { fitScale, pieceBounds, type RoomSize } from '@/domain/planner';
import { typography, useTheme } from '@/ui';

const LABEL_SIZE = typography.caption.fontSize;

/** Where the room sits in a viewport: pixels per mm, and the room's top-left corner. */
export function planFrame(
  room: RoomSize,
  size: { width: number; height: number },
  padding: number,
): { scale: number; originX: number; originY: number } {
  const scale = fitScale(room, size, padding);
  return {
    scale,
    originX: (size.width - room.widthMm * scale) / 2,
    originY: (size.height - room.lengthMm * scale) / 2,
  };
}

type Props = {
  room: RoomSize;
  pieces: LayoutPiece[];
  size: { width: number; height: number };
  padding: number;
  /** Draws a grid when set. */
  grid?: { stepMm: number; majorEvery: number };
  selectedId?: number | null;
  labels?: boolean;
  /** Pieces with problems, drawn red (error) or amber (warning). */
  severities?: Map<number, Severity>;
};

/** A room drawn to scale with its pieces; shared by the editor and layout thumbnails. */
export function PlanDrawing({
  room,
  pieces,
  size,
  padding,
  grid,
  selectedId,
  labels,
  severities,
}: Props) {
  const colors = useTheme();
  const { scale, originX, originY } = planFrame(room, size, padding);
  if (scale <= 0) return null;

  const px = (mm: number) => mm * scale;
  const gridLines = [];
  if (grid) {
    const minorVisible = px(grid.stepMm) >= 6;
    for (const [axis, extent, across] of [
      ['x', room.widthMm, room.lengthMm],
      ['y', room.lengthMm, room.widthMm],
    ] as const) {
      for (let i = 1; i * grid.stepMm < extent; i++) {
        const major = i % grid.majorEvery === 0;
        if (!major && !minorVisible) continue;
        const at = px(i * grid.stepMm);
        gridLines.push(
          <Line
            key={`${axis}${i}`}
            x1={axis === 'x' ? at : 0}
            y1={axis === 'x' ? 0 : at}
            x2={axis === 'x' ? at : px(across)}
            y2={axis === 'x' ? px(across) : at}
            stroke={major ? colors.textMuted : colors.border}
            strokeOpacity={major ? 0.4 : 0.8}
            strokeWidth={1}
          />,
        );
      }
    }
  }

  return (
    <Svg width={size.width} height={size.height}>
      <G transform={`translate(${originX} ${originY})`}>
        <Rect width={px(room.widthMm)} height={px(room.lengthMm)} fill={colors.surface} />
        {gridLines}
        {pieces.map((piece) => (
          <PieceShape
            key={piece.id}
            piece={piece}
            scale={scale}
            selected={piece.id === selectedId}
            label={labels ?? false}
            severity={severities?.get(piece.id)}
          />
        ))}
        <Rect
          width={px(room.widthMm)}
          height={px(room.lengthMm)}
          fill="none"
          stroke={colors.text}
          strokeWidth={labels ? 2 : 1}
        />
      </G>
    </Svg>
  );
}

function PieceShape({
  piece,
  scale,
  selected,
  label: showLabels,
  severity,
}: {
  piece: LayoutPiece;
  scale: number;
  selected: boolean;
  label: boolean;
  severity?: Severity;
}) {
  const colors = useTheme();
  const tint =
    severity === 'error' ? colors.danger : severity === 'warning' ? colors.warning : colors.primary;
  const width = piece.widthMm * scale;
  const depth = piece.depthMm * scale;
  const bounds = pieceBounds(piece);
  const maxChars = Math.floor(((bounds.right - bounds.left) * scale) / (LABEL_SIZE * 0.6));
  const label =
    piece.label.length <= maxChars ? piece.label : `${piece.label.slice(0, maxChars - 1)}…`;
  const showLabel =
    showLabels && maxChars >= 2 && (bounds.bottom - bounds.top) * scale >= LABEL_SIZE;

  return (
    <G>
      <G
        transform={`translate(${piece.xMm * scale} ${piece.yMm * scale}) rotate(${piece.rotationDeg})`}>
        <Rect
          x={-width / 2}
          y={-depth / 2}
          width={width}
          height={depth}
          fill={tint}
          fillOpacity={selected ? 0.35 : 0.15}
          stroke={tint}
          strokeWidth={selected ? 2.5 : 1}
        />
        {/* The thicker edge marks the front, so 180° turns are visible. */}
        <Line
          x1={-width / 2}
          y1={depth / 2}
          x2={width / 2}
          y2={depth / 2}
          stroke={tint}
          strokeWidth={3}
        />
      </G>
      {showLabel ? (
        // Drawn unrotated, so labels stay readable whichever way the piece faces.
        <SvgText
          x={piece.xMm * scale}
          y={piece.yMm * scale + LABEL_SIZE * 0.35}
          fontSize={LABEL_SIZE}
          fontWeight={selected ? '600' : '400'}
          fill={colors.text}
          textAnchor="middle">
          {label}
        </SvgText>
      ) : null}
    </G>
  );
}
