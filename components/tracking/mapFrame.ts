import type { LngLat } from "@/types/tracking";

/** The drawn map's flat plane: metres from here, x east and y south, matching accra.ts. */
const ORIGIN: LngLat = [-0.187, 5.6037];
const METRES_PER_LAT = 110_574;
const METRES_PER_LNG = 111_320 * Math.cos((ORIGIN[1] * Math.PI) / 180);
/** The closest the map goes in, as metres across. */
const NEAREST_METRES = 700;

export type Point = { x: number; y: number };
/** `top` and `bottom` are the parts covered by something else. */
export type Size = { width: number; height: number; top: number; bottom: number };
/** Screen = plane * scale + (x, y). */
export type Frame = { scale: number; x: number; y: number };

export const onPlane = ([lng, lat]: LngLat): Point => ({
  x: (lng - ORIGIN[0]) * METRES_PER_LNG,
  y: (ORIGIN[1] - lat) * METRES_PER_LAT,
});

export function onScreen(frame: Frame, at: LngLat): Point {
  const p = onPlane(at);
  return { x: frame.x + p.x * frame.scale, y: frame.y + p.y * frame.scale };
}

function margins({ width, height, top, bottom }: Size) {
  const side = Math.min(48, width / 6);
  const open = height - top - bottom;
  return { top: top + Math.min(64, open / 4), bottom: bottom + Math.min(36, open / 5), left: side, right: side };
}

/** Puts every point in view, with room for the pins that stand on them. */
export function frameAround(points: readonly LngLat[], size: Size): Frame {
  const pad = margins(size);
  const flat = points.map(onPlane);
  const xs = flat.map((p) => p.x);
  const ys = flat.map((p) => p.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const width = Math.max(1, size.width - pad.left - pad.right);
  const height = Math.max(1, size.height - pad.top - pad.bottom);
  const scale = Math.min(width / Math.max(1, right - left), height / Math.max(1, bottom - top), size.width / NEAREST_METRES);
  return {
    scale,
    x: pad.left + width / 2 - ((left + right) / 2) * scale,
    y: pad.top + height / 2 - ((top + bottom) / 2) * scale,
  };
}

/**
 * Whether the map should move. It stays put while the rider is well inside it and the trip still
 * fills it, so the picture doesn't shift under the reader every few seconds.
 */
export function needsNewFrame(shown: Frame, wanted: Frame, rider: LngLat, size: Size): boolean {
  const spot = onScreen(shown, rider);
  const pad = margins(size);
  const [side, top, bottom] = [pad.left * 0.5, pad.top * 0.6, pad.bottom * 0.6];
  const inside = spot.x > side && spot.x < size.width - side && spot.y > top && spot.y < size.height - bottom;
  return !inside || Math.abs(Math.log2(wanted.scale / shown.scale)) > 0.6;
}

type PlaceName = readonly [name: string, x: number, y: number];

/** Place names that fit: inside the map, clear of the marks and of each other. */
export function visiblePlaces(places: readonly PlaceName[], frame: Frame, size: Size, taken: readonly Point[]) {
  const shown: (Point & { name: string; half: number })[] = [];
  for (const [name, px, py] of places) {
    const x = frame.x + px * frame.scale;
    const y = frame.y + py * frame.scale;
    const half = name.length * 3.6 + 6;
    if (x - half < 4 || x + half > size.width - 4 || y < size.top + 14 || y > size.height - size.bottom - 26) continue;
    if (taken.some((mark) => Math.abs(mark.x - x) < half + 26 && Math.abs(mark.y - y) < 40)) continue;
    if (shown.some((other) => Math.abs(other.x - x) < other.half + half + 14 && Math.abs(other.y - y) < 34)) continue;
    shown.push({ name, x, y, half });
  }
  return shown;
}
