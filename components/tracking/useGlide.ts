import type { LngLat, TrackedRoute } from "@/types/tracking";
import { alongPath, bearing, distanceMetres, pathBetween, shortestTurn } from "@/utils/mapMotion";
import { useEffect, useRef, useState } from "react";

/** A little longer than the poll, so the rider is still moving when the next position lands. */
const GLIDE_MS = 5_400;
/** Further than this between two positions means a gap in the signal, not a ride. */
const JUMP_METRES = 1_500;
/** Smaller moves are GPS noise and don't turn the rider round. */
const TURN_METRES = 6;
/** The rider covers a few points a second on screen, so a frame this often already looks smooth. */
const FRAME_MS = 48;
/** The road ahead is a heavier thing to redraw than the rider, and shrinks slowly. */
const ROUTE_REDRAW_MS = 250;

export type Glide = {
  /** Where the rider is drawn, which trails the last reported position while gliding. */
  at: LngLat;
  /** Degrees from north. Counts on past 360, so turning never spins the long way round. */
  angle: number;
  /** What is left of the way to the last reported position. The same array until it is worth redrawing. */
  rest: LngLat[];
  /** The road the rider was on when this glide began. */
  route: TrackedRoute | null;
};

/** Moves the rider from one reported position to the next along the road, as one unbroken ride. */
export function useGlide({
  rider: [lng, lat],
  heading,
  route,
  still,
}: {
  rider: LngLat;
  heading: number | null;
  route: TrackedRoute | null;
  /** Reduce Motion, or a position too old to be moving. */
  still: boolean;
}): Glide {
  const now = useRef<Glide | null>(null);
  const [shown, setShown] = useState<Glide>(() => ({
    at: [lng, lat],
    angle: heading ?? (route ? bearing([lng, lat], route.points[1]) : 0),
    rest: [[lng, lat]],
    route,
  }));

  useEffect(() => {
    const to: LngLat = [lng, lat];
    const before = now.current;
    const show = (next: Glide) => {
      now.current = next;
      setShown(next);
    };
    const moved = before ? distanceMetres(before.at, to) : 0;
    const turned =
      heading ??
      (before && moved > TURN_METRES ? bearing(before.at, to) : null) ??
      (!before && route ? bearing(to, route.points[1]) : null);
    const from = before?.angle ?? turned ?? 0;

    if (!before || still || moved <= 1 || moved >= JUMP_METRES) {
      show({ at: to, angle: turned === null ? from : shortestTurn(from, turned), rest: [to], route });
      return;
    }

    const path = pathBetween(before.route?.points ?? null, before.at, to);
    let angle = from;
    let started = 0;
    let drawn = 0;
    let redrawn = 0;
    let ahead: LngLat[] = path;
    let frame = requestAnimationFrame(function step(time) {
      started ||= time;
      const share = Math.min(1, (time - started) / GLIDE_MS);
      if (time - drawn >= FRAME_MS || share === 1) {
        drawn = time;
        const { point, heading: along, rest } = alongPath(path, share);
        const aim = along !== null && moved > TURN_METRES ? along : turned;
        // Eases into a turn rather than snapping round at every bend.
        if (aim !== null) angle += (shortestTurn(angle, aim) - angle) * 0.3;
        if (time - redrawn >= ROUTE_REDRAW_MS || share === 1) {
          redrawn = time;
          ahead = rest;
        }
        show({ at: point, angle, rest: ahead, route });
      }
      if (share < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [lng, lat, heading, route, still]);

  return shown;
}
