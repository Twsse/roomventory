/**
 * Zoom and pan for the planner canvas, in screen pixels. A view maps a point on the fitted
 * (unzoomed) plan to the screen as `point * zoom + (x, y)`. Zoom 1 with no offset shows the
 * whole room; zoomed in, the plan always covers the canvas, so it can't be lost off-screen.
 */

export type View = { zoom: number; x: number; y: number };

export const FIT_VIEW: View = { zoom: 1, x: 0, y: 0 };

export const MAX_ZOOM = 8;

type Size = { width: number; height: number };
type Point = { x: number; y: number };

/** Keeps the zoom within 1–MAX_ZOOM and the plan covering the canvas. */
export function clampView(view: View, size: Size): View {
  const zoom = Math.min(Math.max(view.zoom, 1), MAX_ZOOM);
  const clamp = (value: number, extent: number) =>
    Math.min(Math.max(value, extent * (1 - zoom)), 0);
  return { zoom, x: clamp(view.x, size.width), y: clamp(view.y, size.height) };
}

/** Zooms by `factor`, keeping the plan point under `focal` (a screen point) where it is. */
export function zoomAt(view: View, factor: number, focal: Point, size: Size): View {
  const zoom = Math.min(Math.max(view.zoom * factor, 1), MAX_ZOOM);
  const applied = zoom / view.zoom;
  return clampView(
    {
      zoom,
      x: focal.x - (focal.x - view.x) * applied,
      y: focal.y - (focal.y - view.y) * applied,
    },
    size,
  );
}

/** Moves the view by a finger movement in screen pixels. */
export function panBy(view: View, dx: number, dy: number, size: Size): View {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy }, size);
}

export function isFit(view: View): boolean {
  return view.zoom === 1 && view.x === 0 && view.y === 0;
}
