import { clampView, FIT_VIEW, isFit, MAX_ZOOM, panBy, zoomAt } from './viewport';

const size = { width: 400, height: 300 };

describe('zoomAt', () => {
  it('keeps the point under the fingers in place', () => {
    const focal = { x: 100, y: 200 };
    const view = zoomAt(FIT_VIEW, 2, focal, size);
    expect(view.zoom).toBe(2);
    // The plan point that was under the fingers is still there: point * zoom + offset.
    expect(100 * view.zoom + view.x).toBe(100);
    expect(200 * view.zoom + view.y).toBe(200);
  });

  it('stays between fitting the room and the maximum zoom', () => {
    expect(zoomAt(FIT_VIEW, 0.5, { x: 0, y: 0 }, size)).toEqual(FIT_VIEW);
    expect(zoomAt(FIT_VIEW, 100, { x: 0, y: 0 }, size).zoom).toBe(MAX_ZOOM);
  });

  it('returns to the fitted view when zoomed all the way out', () => {
    const zoomed = zoomAt(FIT_VIEW, 3, { x: 300, y: 50 }, size);
    expect(isFit(zoomAt(zoomed, 1 / 3, { x: 10, y: 10 }, size))).toBe(true);
  });
});

describe('panBy', () => {
  it("doesn't pan the fitted view", () => {
    expect(panBy(FIT_VIEW, 50, -20, size)).toEqual(FIT_VIEW);
  });

  it('pans a zoomed view, but keeps the plan covering the canvas', () => {
    const zoomed = { zoom: 2, x: -200, y: -150 };
    expect(panBy(zoomed, 50, 20, size)).toEqual({ zoom: 2, x: -150, y: -130 });
    expect(panBy(zoomed, 1000, -1000, size)).toEqual({ zoom: 2, x: 0, y: -300 });
  });
});

describe('clampView', () => {
  it('limits the zoom and offsets', () => {
    expect(clampView({ zoom: 0.5, x: 10, y: 10 }, size)).toEqual(FIT_VIEW);
  });
});
