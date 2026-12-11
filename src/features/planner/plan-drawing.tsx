import {
  Circle,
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
import { fixtureDrawOrder, fixtureName, type Fixture } from '@/domain/fixtures';
import { nearestWallGaps, type WallGap } from '@/domain/dimensions';
import { pieceStyle, resolvePieceType } from '@/domain/piece-types';
import { pieceShade } from '@/domain/shading';
import { floorPattern, type FloorKind } from '@/domain/floors';
import type { Severity } from '@/domain/geometry';
import { doorSwing, openingFrame, type Opening } from '@/domain/openings';
import {
  bodyOffset,
  drawOrder,
  fitScale,
  footprintBox,
  isLShaped,
  lOutline,
  pieceBounds,
  type PieceGeometry,
  type Point,
  type RoomSize,
} from '@/domain/planner';
import { formatLength, type UnitSystem } from '@/domain/units';
import { FIT_VIEW, type View } from '@/domain/viewport';
import { radius, typography, useAccents, useFloors, useTheme } from '@/ui';

const LABEL_SIZE = typography.caption.fontSize;

/** Floor planks or tiles closer together than this on screen are left out (tint only). */
const MIN_PATTERN_PX = 8;

/** Wall thickness on screen. Walls keep this width at any zoom, so small rooms don't get huge walls. */
export const WALL_PX = { editor: 8, thumbnail: 3 } as const;

/**
 * Where the room sits in a viewport: pixels per mm, the room's inner top-left corner, and
 * how many mm the walls (`wallPx` wide on screen) take up at this scale. `view` zooms and
 * pans the fitted plan (see `src/domain/viewport.ts`).
 */
export function planFrame(
  room: RoomSize,
  size: { width: number; height: number },
  padding: number,
  wallPx: number,
  view: View = FIT_VIEW,
): { scale: number; originX: number; originY: number; wallMm: number } {
  const fitted = fitScale(room, size, padding + wallPx);
  const scale = fitted * view.zoom;
  // The fitted plan's corner, then zoomed and panned like any other screen point.
  const fittedX = (size.width - room.widthMm * fitted) / 2;
  const fittedY = (size.height - room.lengthMm * fitted) / 2;
  return {
    scale,
    originX: fittedX * view.zoom + view.x,
    originY: fittedY * view.zoom + view.y,
    wallMm: scale > 0 ? wallPx / scale : 0,
  };
}

type Props = {
  room: RoomSize;
  /** The room's floor finish; plain when unset. */
  floor?: FloorKind;
  pieces: LayoutPiece[];
  /** Doors and windows in the walls. */
  openings?: readonly Opening[];
  /** Built-in fixtures, drawn under the furniture. */
  fixtures?: readonly Fixture[];
  size: { width: number; height: number };
  padding: number;
  /** Wall thickness in pixels; see WALL_PX. */
  wallPx: number;
  /** Draws a grid when set. */
  grid?: { stepMm: number; majorEvery: number };
  selectedId?: number | null;
  selectedOpeningId?: number | null;
  selectedFixtureId?: number | null;
  labels?: boolean;
  /** Pieces with problems, drawn red (error) or amber (warning). */
  severities?: Map<number, Severity>;
  /** Fixtures with problems, drawn red. */
  fixtureSeverities?: Map<number, Severity>;
  /** The piece being dragged: draws its distances to the nearest walls. */
  dimensions?: { piece: PieceGeometry; units: UnitSystem } | null;
  /** Zoom and pan; the whole room when unset. */
  view?: View;
};

/** A room drawn to scale with its pieces; shared by the editor and layout thumbnails. */
export function PlanDrawing({
  room,
  floor = 'plain',
  pieces,
  openings = [],
  fixtures = [],
  size,
  padding,
  wallPx,
  grid,
  selectedId,
  selectedOpeningId,
  selectedFixtureId,
  labels,
  severities,
  fixtureSeverities,
  dimensions,
  view,
}: Props) {
  const colors = useTheme();
  const floorColor = useFloors()[floor];
  const { scale, originX, originY, wallMm } = planFrame(room, size, padding, wallPx, view);
  if (scale <= 0) return null;

  const px = (mm: number) => mm * scale;
  const pattern = floorPattern(floor, room);
  const patternShown = pattern.lines.length > 0 && px(pattern.spacingMm) >= MIN_PATTERN_PX;
  const gridLines = [];
  if (grid) {
    // Planks or tiles already divide the floor, so only the major lines stay on top.
    const minorVisible = px(grid.stepMm) >= 6 && !patternShown;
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
        <Rect width={px(room.widthMm)} height={px(room.lengthMm)} fill={floorColor.fill} />
        {patternShown ? (
          <Path
            d={pattern.lines
              .map(([a, b]) => `M${px(a.x)},${px(a.y)} L${px(b.x)},${px(b.y)}`)
              .join(' ')}
            stroke={floorColor.line}
            strokeWidth={1}
          />
        ) : null}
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
        {fixtureDrawOrder(fixtures).map((fixture) => (
          <FixtureShape
            key={fixture.id}
            fixture={fixture}
            scale={scale}
            selected={fixture.id === selectedFixtureId}
            label={labels ?? false}
            severity={fixtureSeverities?.get(fixture.id)}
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
            shadowScale={wallPx / WALL_PX.editor}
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
        {dimensions
          ? nearestWallGaps(dimensions.piece, room).map((gap) => (
              <DimensionLine key={gap.wall} gap={gap} scale={scale} units={dimensions.units} />
            ))
          : null}
      </G>
    </Svg>
  );
}

/**
 * A band of height `h` along the top (back) edge of a `w` × `d` rectangle centred on the
 * origin, with the rectangle's top corners rounded by `r`.
 */
function bandPath(w: number, d: number, h: number, r: number): string {
  const x0 = -w / 2;
  const x1 = w / 2;
  const y0 = -d / 2;
  const y1 = y0 + h;
  // Keep the corner arcs inside the band; below them the sides are straight.
  const rr = Math.min(r, h, w / 2);
  return [
    `M ${x0} ${y1}`,
    `L ${x0} ${y0 + rr}`,
    `A ${rr} ${rr} 0 0 1 ${x0 + rr} ${y0}`,
    `L ${x1 - rr} ${y0}`,
    `A ${rr} ${rr} 0 0 1 ${x1} ${y0 + rr}`,
    `L ${x1} ${y1}`,
    'Z',
  ].join(' ');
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

/** Tick length at each end of a dimension line, and the label's padding, in pixels. */
const TICK_PX = 6;
const PILL_PAD_PX = 4;

/**
 * A measured gap between a wall and the dragged piece: a line with end ticks and its
 * length on a pill, which moves beside the line when the gap is too short to hold it.
 */
function DimensionLine({ gap, scale, units }: { gap: WallGap; scale: number; units: UnitSystem }) {
  const colors = useTheme();
  const x1 = gap.from.x * scale;
  const y1 = gap.from.y * scale;
  const x2 = gap.to.x * scale;
  const y2 = gap.to.y * scale;
  const across = gap.wall === 'left' || gap.wall === 'right';
  const text = formatLength(gap.gapMm, units);
  const pillW = text.length * LABEL_SIZE * 0.6 + PILL_PAD_PX * 2;
  const pillH = LABEL_SIZE + PILL_PAD_PX * 2;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const fits = length >= (across ? pillW : pillH) + TICK_PX * 2;
  // Centred on the line, or just beside it (above a level line, right of an upright one).
  let cx = (x1 + x2) / 2;
  let cy = (y1 + y2) / 2;
  if (!fits) {
    if (across) cy -= pillH / 2 + TICK_PX;
    else cx += pillW / 2 + TICK_PX;
  }
  const tick = (x: number, y: number) =>
    across ? (
      <Line x1={x} y1={y - TICK_PX / 2} x2={x} y2={y + TICK_PX / 2} stroke={colors.primary} />
    ) : (
      <Line x1={x - TICK_PX / 2} y1={y} x2={x + TICK_PX / 2} y2={y} stroke={colors.primary} />
    );

  return (
    <G>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colors.primary} strokeWidth={1.5} />
      {tick(x1, y1)}
      {tick(x2, y2)}
      <Rect
        x={cx - pillW / 2}
        y={cy - pillH / 2}
        width={pillW}
        height={pillH}
        rx={radius.sm}
        fill={colors.surface}
        stroke={colors.primary}
        strokeWidth={1}
      />
      <SvgText
        x={cx}
        y={cy + LABEL_SIZE * 0.35}
        fontSize={LABEL_SIZE}
        fontWeight="600"
        fill={colors.primary}
        textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
}

/** How many characters of a label fit across `widthPx`, and whether it fits at all. */
function fitLabel(text: string, widthPx: number, heightPx: number): string | null {
  const maxChars = Math.floor(widthPx / (LABEL_SIZE * 0.6));
  if (maxChars < 2 || heightPx < LABEL_SIZE) return null;
  return text.length <= maxChars ? text : `${text.slice(0, maxChars - 1)}…`;
}

/**
 * A built-in fixture: a flat wall-coloured shape with a simple symbol for its kind (sink
 * basin, stove rings, toilet bowl…), so it reads as part of the room, not furniture.
 */
function FixtureShape({
  fixture,
  scale,
  selected,
  label: showLabels,
  severity,
}: {
  fixture: Fixture;
  scale: number;
  selected: boolean;
  label: boolean;
  severity?: Severity;
}) {
  const colors = useTheme();
  // Problems override the selection colour, so they read the same as on pieces.
  const flagged =
    severity === 'error' ? colors.danger : severity === 'warning' ? colors.warning : null;
  const stroke = flagged ?? (selected ? colors.primary : colors.textMuted);
  const w = fixture.widthMm * scale;
  const d = fixture.depthMm * scale;
  const short = Math.min(w, d);
  const line = { fill: 'none', stroke, strokeWidth: 1 };

  let symbol = null;
  switch (fixture.kind) {
    case 'sink': {
      const m = short * 0.15;
      symbol = (
        <>
          <Rect
            x={-w / 2 + m}
            y={-d / 2 + m}
            width={w - 2 * m}
            height={d - 2 * m}
            rx={m}
            {...line}
          />
          <Circle cx={0} cy={-d / 2 + m * 1.8} r={short * 0.05} {...line} />
        </>
      );
      break;
    }
    case 'washbasin':
      symbol = (
        <>
          <Ellipse cx={0} cy={d * 0.05} rx={w * 0.35} ry={d * 0.3} {...line} />
          <Circle cx={0} cy={-d * 0.35} r={short * 0.05} {...line} />
        </>
      );
      break;
    case 'stove':
      symbol = (
        <>
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sy) => (
              <Circle
                key={`${sx}${sy}`}
                cx={(sx * w) / 4}
                cy={(sy * d) / 4}
                r={short * 0.15}
                {...line}
              />
            )),
          )}
        </>
      );
      break;
    case 'fridge':
      symbol = <Line x1={-w / 2} y1={d * 0.38} x2={w / 2} y2={d * 0.38} {...line} />;
      break;
    case 'toilet': {
      const tank = d * 0.28;
      symbol = (
        <>
          <Line x1={-w / 2} y1={-d / 2 + tank} x2={w / 2} y2={-d / 2 + tank} {...line} />
          <Ellipse cx={0} cy={tank / 2} rx={w * 0.38} ry={(d - tank) * 0.44} {...line} />
        </>
      );
      break;
    }
    case 'bathtub': {
      const m = short * 0.1;
      symbol = (
        <>
          <Rect
            x={-w / 2 + m}
            y={-d / 2 + m}
            width={w - 2 * m}
            height={d - 2 * m}
            rx={short * 0.25}
            {...line}
          />
          <Circle cx={-w / 2 + m * 3} cy={0} r={short * 0.05} {...line} />
        </>
      );
      break;
    }
    case 'shower':
      symbol = (
        <>
          <Line x1={-w / 2} y1={-d / 2} x2={w / 2} y2={d / 2} {...line} />
          <Line x1={w / 2} y1={-d / 2} x2={-w / 2} y2={d / 2} {...line} />
          <Circle cx={0} cy={0} r={short * 0.06} fill={colors.surface} stroke={stroke} />
        </>
      );
      break;
  }

  // Counters and other built-ins have no symbol, so they're named; the rest only if renamed.
  const named = fixture.kind === 'counter' || fixture.kind === 'other' || !!fixture.label?.trim();
  const bounds = pieceBounds(fixture);
  const text =
    showLabels && named
      ? fitLabel(
          fixtureName(fixture),
          (bounds.right - bounds.left) * scale,
          (bounds.bottom - bounds.top) * scale,
        )
      : null;

  return (
    <G>
      <G
        transform={`translate(${fixture.xMm * scale} ${fixture.yMm * scale}) rotate(${fixture.rotationDeg})`}>
        <Rect
          x={-w / 2}
          y={-d / 2}
          width={w}
          height={d}
          fill={flagged ?? (selected ? colors.primary : colors.textMuted)}
          fillOpacity={selected || flagged ? 0.25 : 0.18}
          stroke={stroke}
          strokeWidth={selected ? 2.5 : 1}
        />
        {symbol}
      </G>
      {text ? (
        <SvgText
          x={fixture.xMm * scale}
          y={fixture.yMm * scale + LABEL_SIZE * 0.35}
          fontSize={LABEL_SIZE}
          fontWeight={selected ? '600' : '400'}
          fill={colors.textMuted}
          textAnchor="middle">
          {text}
        </SvgText>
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
  shadowScale,
}: {
  piece: LayoutPiece;
  scale: number;
  selected: boolean;
  label: boolean;
  severity?: Severity;
  /** Shrinks the shadows in thumbnails; 1 in the editor. */
  shadowScale: number;
}) {
  const colors = useTheme();
  const accents = useAccents();
  // The type only changes the outline treatment; see `pieceStyle`.
  const style = pieceStyle(resolvePieceType(piece.pieceType, piece.label), piece);
  const shade = pieceShade(piece.heightMm, selected, style.fillWeight);
  // Rugs and mats lie flat: no shadow.
  const shadowPx = piece.floorCovering ? 0 : shade.shadowPx * shadowScale;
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

  // Taller pieces are filled stronger (see `pieceShade`).
  const outline = {
    fill: tint,
    fillOpacity: shade.fillOpacity,
    stroke: tint,
    strokeWidth: (selected ? 2.5 : oneOff ? 1.5 : 1) * style.strokeWeight,
    strokeDasharray: oneOff ? '5 3' : undefined,
  };
  const shadowStyle = { fill: colors.planShadow, stroke: 'none' };
  // An opaque base under the tint, so pieces read solid and their own shadow (or what they
  // stand on) doesn't show through.
  const baseStyle = { fill: colors.surface, stroke: 'none' };
  const toPx = (list: Point[]) => list.map((p) => `${p.x * scale},${p.y * scale}`).join(' ');
  const rad = (piece.rotationDeg * Math.PI) / 180;
  // An L's label sits on its body, not on the extra part.
  const labelOffset = bodyOffset(piece);
  const labelX = piece.xMm - labelOffset * Math.sin(rad);
  const labelY = piece.yMm + labelOffset * Math.cos(rad);

  const corner = style.cornerMm * scale;
  const band = Math.min(style.backBandMm, piece.depthMm) * scale;
  // A backrest or headboard: a stronger band along the back edge, rounded like the piece.
  const backBand =
    band > 0 && piece.shape !== 'round' ? (
      <Path
        d={
          lShaped
            ? // An L's back edge is the top of its whole footprint, body and extra part.
              bandPath(width, footprintBox(piece).depthMm * scale, band, 0)
            : bandPath(width, depth, band, corner)
        }
        fill={tint}
        fillOpacity={Math.min(outline.fillOpacity + 0.3, 1)}
        stroke="none"
      />
    ) : null;

  // Decor gets a soft, lobed edge when round (rugs stay smooth: they lie flat).
  const lobed = piece.shape === 'round' && style.lobes > 0 && !piece.floorCovering;

  // The plain outline in a given style; the shadow is the same shape, flat and offset.
  function silhouette(paint: typeof outline | typeof shadowStyle) {
    if (lobed) return <Path d={lobedPath(width / 2, depth / 2, style.lobes)} {...paint} />;
    if (piece.shape === 'round') {
      return <Ellipse cx={0} cy={0} rx={width / 2} ry={depth / 2} {...paint} />;
    }
    if (lShaped) return <Polygon points={toPx(lOutline(piece).outline)} {...paint} />;
    return (
      <Rect
        x={-width / 2}
        y={-depth / 2}
        width={width}
        height={depth}
        rx={corner}
        ry={corner}
        {...paint}
      />
    );
  }

  // A thin inner outline (a shade's ring, a planter's rim, a rug's border), when there's
  // room for it on screen.
  const inset = style.insetMm * scale;
  const innerW = width / 2 - inset;
  const innerD = depth / 2 - inset;
  const innerPaint = {
    fill: 'none',
    stroke: tint,
    strokeWidth: 1,
    strokeOpacity: 0.9,
  };
  const inner =
    inset > 0 && !lShaped && Math.min(innerW, innerD) >= 3 ? (
      piece.shape === 'round' ? (
        <>
          <Ellipse cx={0} cy={0} rx={innerW} ry={innerD} {...innerPaint} />
          {piece.floorCovering ? null : (
            // The centre, like a lamp's bulb or a plant's stem seen from above.
            <Ellipse
              cx={0}
              cy={0}
              rx={Math.max(innerW * 0.3, 1.5)}
              ry={Math.max(innerD * 0.3, 1.5)}
              fill={tint}
              fillOpacity={Math.min(outline.fillOpacity + 0.3, 1)}
              stroke="none"
            />
          )}
        </>
      ) : (
        <Rect
          x={-innerW}
          y={-innerD}
          width={innerW * 2}
          height={innerD * 2}
          rx={Math.max(corner - inset, 0)}
          ry={Math.max(corner - inset, 0)}
          {...innerPaint}
        />
      )
    ) : null;

  let body;
  if (piece.shape === 'round') {
    // Round pieces have no front edge.
    body = (
      <>
        {silhouette(outline)}
        {inner}
      </>
    );
  } else if (lShaped) {
    const { outline: points, front } = lOutline(piece);
    body = (
      <>
        <Polygon points={toPx(points)} {...outline} />
        {backBand}
        {/* The thicker inside edges mark the front, so turns are visible. */}
        {style.frontEdge ? (
          <Polyline points={toPx(front)} fill="none" stroke={tint} strokeWidth={3} />
        ) : null}
      </>
    );
  } else {
    body = (
      <>
        {silhouette(outline)}
        {backBand}
        {inner}
        {/* The thicker edge (or the back band) marks the front, so 180° turns are visible. */}
        {style.frontEdge ? (
          <Line
            x1={-width / 2 + corner}
            y1={depth / 2}
            x2={width / 2 - corner}
            y2={depth / 2}
            stroke={tint}
            strokeWidth={3}
          />
        ) : null}
      </>
    );
  }

  const x = piece.xMm * scale;
  const y = piece.yMm * scale;
  return (
    <G>
      {shadowPx > 0 ? (
        // Light from above: the shadow falls down and a little to the right, whatever the turn.
        <G
          transform={`translate(${x + shadowPx * 0.5} ${y + shadowPx}) rotate(${piece.rotationDeg})`}>
          {silhouette(shadowStyle)}
        </G>
      ) : null}
      <G transform={`translate(${x} ${y}) rotate(${piece.rotationDeg})`}>
        {silhouette(baseStyle)}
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

/**
 * A round outline with soft lobes, centred on 0,0: each lobe bulges out to the full radius
 * between dips 12% further in, so it stays inside the piece's footprint.
 */
function lobedPath(rx: number, ry: number, lobes: number): string {
  const dip = 0.88;
  const step = (Math.PI * 2) / lobes;
  // A quadratic curve peaks halfway between its ends and its control point.
  const control = 2 - dip * Math.cos(step / 2);
  const at = (angle: number, r: number) =>
    `${(Math.cos(angle) * rx * r).toFixed(2)} ${(Math.sin(angle) * ry * r).toFixed(2)}`;
  let d = `M ${at(0, dip)}`;
  for (let i = 0; i < lobes; i++) {
    d += ` Q ${at((i + 0.5) * step, control)} ${at((i + 1) * step, dip)}`;
  }
  return `${d} Z`;
}
