import type { GraphEditorBounds } from "../../core";
import { graphCanvasEdgeCurveMargin } from "./render-plan";
import { getGraphCanvasCubicPoint, type GraphCanvasCubic } from "./wire-ties";

type Point = { x: number; y: number };

/**
 * Screen pixels around an Edge's path within which a dragged node or payload counts as over it
 * (#200). Never less than half the 16px hit stroke in graph units, so what the pointer can click
 * is always a drop target too.
 */
export const graphCanvasEdgeDropScreenTolerance = 8;

const edgeDropSamplesPerCubic = 24;

/** The hit tolerance in graph units at `zoom`. */
export function getGraphCanvasEdgeDropTolerance(zoom: number) {
  return Math.max(
    graphCanvasEdgeCurveMargin,
    graphCanvasEdgeDropScreenTolerance / (zoom > 0 ? zoom : 1),
  );
}

/** The square around `point` that an edge spatial index is queried with. */
export function getGraphCanvasEdgeDropQueryBounds(
  point: Point,
  tolerance: number,
): GraphEditorBounds {
  return {
    x: point.x - tolerance,
    y: point.y - tolerance,
    width: tolerance * 2,
    height: tolerance * 2,
  };
}

function getPointSegmentDistance(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0
      ? 0
      : Math.min(
          1,
          Math.max(0, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared),
        );
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

/**
 * Distance from `point` to the path drawn through `cubics`, sampled like the tie stroke. A segment
 * whose control-point hull, grown by `limit`, misses the point is skipped, so the result is
 * `Infinity` whenever the path is farther than `limit`.
 */
export function getGraphCanvasCubicsDistance(
  point: Point,
  cubics: readonly GraphCanvasCubic[],
  limit = Number.POSITIVE_INFINITY,
) {
  let best = Number.POSITIVE_INFINITY;
  for (const cubic of cubics) {
    const xs = cubic.map((controlPoint) => controlPoint.x);
    const ys = cubic.map((controlPoint) => controlPoint.y);
    if (
      point.x < Math.min(...xs) - limit ||
      point.x > Math.max(...xs) + limit ||
      point.y < Math.min(...ys) - limit ||
      point.y > Math.max(...ys) + limit
    ) {
      continue;
    }
    let previous = cubic[0];
    for (let sample = 1; sample <= edgeDropSamplesPerCubic; sample += 1) {
      const next = getGraphCanvasCubicPoint(cubic, sample / edgeDropSamplesPerCubic);
      best = Math.min(best, getPointSegmentDistance(point, previous, next));
      previous = next;
    }
  }
  return best;
}

/** An Edge offered to the hit test, with the cubic segments GraphCanvas draws for it. */
export type GraphCanvasEdgeHitCandidate = {
  id: string;
  cubics: readonly GraphCanvasCubic[];
};

/**
 * The Edge whose drawn path passes closest to `point`, within `tolerance` (graph units). Ties go
 * to the earlier candidate, so document order decides between overlapping Edges. `tested` counts
 * the candidates looked at, for work counters.
 */
export function findGraphCanvasEdgeNearPoint(
  point: Point,
  tolerance: number,
  candidates: Iterable<GraphCanvasEdgeHitCandidate>,
): { edgeId: string | null; distance: number; tested: number } {
  let edgeId: string | null = null;
  let distance = Number.POSITIVE_INFINITY;
  let tested = 0;
  for (const candidate of candidates) {
    tested += 1;
    const candidateDistance = getGraphCanvasCubicsDistance(point, candidate.cubics, tolerance);
    if (candidateDistance <= tolerance && candidateDistance < distance) {
      edgeId = candidate.id;
      distance = candidateDistance;
    }
  }
  return { edgeId, distance, tested };
}

/**
 * Where an Edge's menu opens from the keyboard: the middle of its curve, or the tie slot for an
 * Edge routed through a wire tie.
 */
export function getGraphCanvasEdgeAnchorPoint(cubics: readonly GraphCanvasCubic[]): Point {
  if (cubics.length === 0) {
    return { x: 0, y: 0 };
  }
  if (cubics.length > 1) {
    return cubics[0]![3];
  }
  return getGraphCanvasCubicPoint(cubics[0]!, 0.5);
}
