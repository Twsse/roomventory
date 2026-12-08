import {
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Polyline,
  Rect,
  Svg,
  Text as SvgText,
} from 'react-native-svg';

import type { LayoutPiece } from '@/db/layouts-repository';
import type { Severity } from '@/domain/geometry';
import { doorSwing, openingFrame, type Opening } from '@/domain/openings';
import {
  bodyOffset,
  drawOrder,
  fitScale,
  isLShaped,
  lOutline,
  pieceBounds,
  type Point,
  type RoomSize,
} from '@/domain/planner';
import { typography, useAccents, useTheme } from '@/ui';

const LABEL_SIZE = typography.caption.fontSize;

/** Wall thickness on screen. Walls keep this width at any zoom, so small rooms don't get huge walls. */
export const WALL_PX = { editor: 8, thumbnail: 3 } as const;

/**
 * Where the room sits in a viewport: pixels per mm, the room's inner top-left corner, and
 * how many mm the walls (`wallPx` wide on screen) take up at this scale.
 */
export function planFrame(
  room: RoomSize,
  size: { width: number; height: number },
  padding: number,
  wallPx: number,
): { scale: number; originX: number; originY: number; wallMm: number } {
  const scale = fitScale(room, size, padding + wallPx);
  return {
    scale,
    originX: (size.width - room.widthMm * scale) / 2,
    originY: (size.height - room.lengthMm * scale) / 2,
    wallMm: scale > 0 ? wallPx / scale : 0,
  };
}

type Props = {
  room: RoomSize;
  pieces: LayoutPiece[];
  /** Doors and windows in the walls. */
  openings?: readonly Opening[];
  size: { width: number; height: number };
  padding: number;
  /** Wall thickness in pixels; see WALL_PX. */
  wallPx: number;
  /** Draws a grid when set. */
  grid?: { stepMm: number; majorEvery: number };
  selectedId?: number | null;
  selectedOpeningId?: number | null;
  labels?: boolean;
  /** Pieces with problems, drawn red (error) or amber (warning). */
  severities?: Map<number, Severity>;
};

/** A room drawn to scale with its pieces; shared by the editor and layout thumbnails. */
export function PlanDrawing({
  room,
  pieces,
  openings = [],
  size,
  padding,
  wallPx,
  grid,
  selectedId,
  selectedOpeningId,
  labels,
  severities,
}: Props) {
  const colors = useTheme();
  const { scale, originX, originY, wallMm } = planFrame(room, size, padding, wallPx);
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
        {openings.map((opening) => (
          <OpeningShape
            key={opening.id}
            layer="swing"
            opening={opening}
            room={room}
            scale={scale}
            wallMm={wallMm}
            selected={opening.id === selectedOpeningId}
          />
        ))}
        {drawOrder(pieces).map((piece) => (
          <PieceShape
            key={piece.id}
            piece={piece}
            scale={scale}
            selected={piece.id === selectedId}
            label={labels ?? false}
            severity={severities?.get(piece.id)}
          />
        ))}
        <Path d={wallPath(room, scale, wallPx)} fill={colors.textMuted} fillRule="evenodd" />
        {openings.map((opening) => (
          <OpeningShape
            key={opening.id}
            layer="wall"
            opening={opening}
            room={room}
            scale={scale}
            wallMm={wallMm}
            selected={opening.id === selectedOpeningId}
          />
        ))}
      </G>
    </Svg>
  );
}

/** The walls as a band around the room: the outer outline with the room cut out. */
function wallPath(room: RoomSize, scale: number, t: number): string {
  const w = room.widthMm * scale;
  const l = room.lengthMm * scale;
  return `M${-t},${-t} H${w + t} V${l + t} H${-t} Z M0,0 H${w} V${l} H0 Z`;
}

/**
 * A door or window. The "swing" layer (drawn under the furniture) has a door's open leaf
 * and arc; the "wall" layer (drawn over the walls) cuts the gap and marks windows.
 */
function OpeningShape({
  layer,
  opening,
  room,
  scale,
  wallMm,
  selected,
}: {
  layer: 'swing' | 'wall';
  opening: Opening;
  room: RoomSize;
  scale: number;
  /** Wall thickness in mm at this scale. */
  wallMm: number;
  selected: boolean;
}) {
  const colors = useTheme();
  const stroke = selected ? colors.primary : colors.text;
  const points = (list: Point[]) => list.map((p) => `${p.x * scale},${p.y * scale}`).join(' ');
  const { start, end, inward } = openingFrame(opening, room);
  const out = (p: Point, mm: number) => ({ x: p.x - inward.x * mm, y: p.y - inward.y * mm });

  if (layer === 'swing') {
    if (opening.kind !== 'door') return null;
    const [hinge, ...arc] = doorSwing(opening, room, 16);
    return (
      <G>
        <Polyline
          points={points(arc)}
          fill="none"
          stroke={stroke}
          strokeOpacity={0.6}
          strokeDasharray="4 3"
          strokeWidth={1}
        />
        <Polyline
          points={points([hinge, arc[arc.length - 1]])}
          stroke={stroke}
          strokeWidth={selected ? 3 : 2}
        />
      </G>
    );
  }

  const half = wallMm / 2;
  return (
    <G>
      <Polygon
        points={points([start, end, out(end, wallMm), out(start, wallMm)])}
        fill={colors.surface}
        stroke={selected ? colors.primary : 'none'}
        strokeWidth={2}
      />
      {opening.kind === 'window' ? (
        <>
          <Polyline points={points([start, end])} stroke={stroke} strokeWidth={1} />
          <Polyline
            points={points([out(start, half), out(end, half)])}
            stroke={stroke}
            strokeWidth={1}
          />
          <Polyline
            points={points([out(start, wallMm), out(end, wallMm)])}
            stroke={stroke}
            strokeWidth={1}
          />
        </>
      ) : null}
    </G>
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
  const accents = useAccents();
  // Problems override the piece's own colour, so warnings always read the same.
  const tint =
    severity === 'error'
      ? colors.danger
      : severity === 'warning'
        ? colors.warning
        : piece.color
          ? accents[piece.color].base
          : colors.primary;
  // One-off pieces (not from Furniture) get a dashed outline.
  const oneOff = piece.itemId === null;
  const lShaped = isLShaped(piece);
  const width = piece.widthMm * scale;
  const depth = piece.depthMm * scale;
  const bounds = pieceBounds(piece);
  const maxChars = Math.floor(((bounds.right - bounds.left) * scale) / (LABEL_SIZE * 0.6));
  const label =
    piece.label.length <= maxChars ? piece.label : `${piece.label.slice(0, maxChars - 1)}…`;
  const showLabel =
    showLabels && maxChars >= 2 && (bounds.bottom - bounds.top) * scale >= LABEL_SIZE;

  const outline = {
    fill: tint,
    fillOpacity: selected ? 0.35 : 0.15,
    stroke: tint,
    strokeWidth: selected ? 2.5 : oneOff ? 1.5 : 1,
    strokeDasharray: oneOff ? '5 3' : undefined,
  };
  const toPx = (list: Point[]) => list.map((p) => `${p.x * scale},${p.y * scale}`).join(' ');
  const rad = (piece.rotationDeg * Math.PI) / 180;
  // An L's label sits on its body, not on the extra part.
  const labelOffset = bodyOffset(piece);
  const labelX = piece.xMm - labelOffset * Math.sin(rad);
  const labelY = piece.yMm + labelOffset * Math.cos(rad);

  let body;
  if (piece.shape === 'round') {
    // Round pieces have no front edge.
    body = <Ellipse cx={0} cy={0} rx={width / 2} ry={depth / 2} {...outline} />;
  } else if (lShaped) {
    const { outline: points, front } = lOutline(piece);
    body = (
      <>
        <Polygon points={toPx(points)} {...outline} />
        {/* The thicker inside edges mark the front, so turns are visible. */}
        <Polyline points={toPx(front)} fill="none" stroke={tint} strokeWidth={3} />
      </>
    );
  } else {
    body = (
      <>
        <Rect x={-width / 2} y={-depth / 2} width={width} height={depth} {...outline} />
        {/* The thicker edge marks the front, so 180° turns are visible. */}
        <Line
          x1={-width / 2}
          y1={depth / 2}
          x2={width / 2}
          y2={depth / 2}
          stroke={tint}
          strokeWidth={3}
        />
      </>
    );
  }

  return (
    <G>
      <G
        transform={`translate(${piece.xMm * scale} ${piece.yMm * scale}) rotate(${piece.rotationDeg})`}>
        {body}
      </G>
      {showLabel ? (
        // Drawn unrotated, so labels stay readable whichever way the piece faces.
        <SvgText
          x={labelX * scale}
          y={labelY * scale + LABEL_SIZE * 0.35}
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
