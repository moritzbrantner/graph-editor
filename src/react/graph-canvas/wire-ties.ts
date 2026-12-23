import type { GraphEditorBounds, GraphEditorWireTie } from "../../core";
import { getGraphCanvasEdgeCurveBounds } from "./render-plan";
import { getGraphCanvasEdgeCurveHandle } from "./edge-curve";
import type { GraphCanvasPoint } from "./types";

/**
 * Wire-tie geometry for `GraphCanvas` (#83). A tie is a movable point in graph coordinates;
 * each live member Edge is routed from its source port through its own slot in the tie to its
 * target port, so the bundle reads as one cable while every Edge keeps a distinct, selectable
 * path. Everything here is a pure function of graph coordinates: zoom and pan never change it.
 */

type Point = { x: number; y: number };

export type GraphCanvasWireTie = GraphEditorWireTie;

/** Vertical distance between neighbouring member slots inside a tie, in graph units. */
export const graphCanvasWireTieSlotSpacing = 8;
/** Width of a tie's hit target, in graph units (at least a 24px touch target at zoom 1). */
export const graphCanvasWireTieHandleWidth = 24;
/** Minimum stroke length, in graph units, before a tie stroke selects crossings. */
export const graphCanvasWireTieStrokeMinLength = 6;
/** Pointer distance, in screen pixels, before a press on a tie becomes a move. */
export const graphCanvasWireTieDragThreshold = 3;

/** A member Edge's slot in its tie: the point its routed path passes through. */
export type GraphCanvasWireTieRoute = {
  tieId: string;
  point: Point;
  slot: number;
  slotCount: number;
};

const emptyRoutes: ReadonlyMap<string, GraphCanvasWireTieRoute> = new Map();

/**
 * Slot routes for every live member of every tie. Members that are not in `liveEdgeIds` (hidden
 * or missing Edges) take no slot, so a tie never reserves space for, or draws, a dangling Edge.
 */
export function getGraphCanvasWireTieRoutes(
  ties: readonly GraphCanvasWireTie[],
  liveEdgeIds: { has(edgeId: string): boolean },
): ReadonlyMap<string, GraphCanvasWireTieRoute> {
  if (ties.length === 0) {
    return emptyRoutes;
  }
  const routes = new Map<string, GraphCanvasWireTieRoute>();
  for (const tie of ties) {
    const members = getGraphCanvasWireTieLiveMembers(tie, liveEdgeIds, routes);
    members.forEach((edgeId, slot) => {
      routes.set(edgeId, {
        tieId: tie.id,
        point: { x: tie.x, y: tie.y + getGraphCanvasWireTieSlotOffset(slot, members.length) },
        slot,
        slotCount: members.length,
      });
    });
  }
  return routes;
}

function getGraphCanvasWireTieLiveMembers(
  tie: GraphCanvasWireTie,
  liveEdgeIds: { has(edgeId: string): boolean },
  claimed?: { has(edgeId: string): boolean },
) {
  return tie.edgeIds.filter((edgeId) => liveEdgeIds.has(edgeId) && !claimed?.has(edgeId));
}

/** Vertical offset of slot `slot` of `count` from the tie center. */
export function getGraphCanvasWireTieSlotOffset(slot: number, count: number) {
  return (slot - (count - 1) / 2) * graphCanvasWireTieSlotSpacing;
}

/** Size of a tie's hit target for `count` live members. */
export function getGraphCanvasWireTieHandleSize(count: number) {
  return {
    width: graphCanvasWireTieHandleWidth,
    height: Math.max(28, Math.max(count - 1, 0) * graphCanvasWireTieSlotSpacing + 20),
  };
}

/** Graph-space bounds of a tie's hit target. */
export function getGraphCanvasWireTieBounds(
  tie: Pick<GraphCanvasWireTie, "x" | "y">,
  count: number,
): GraphEditorBounds {
  const size = getGraphCanvasWireTieHandleSize(count);
  return {
    x: tie.x - size.width / 2,
    y: tie.y - size.height / 2,
    width: size.width,
    height: size.height,
  };
}

/** A cubic segment: start, two control points, end. */
export type GraphCanvasCubic = readonly [Point, Point, Point, Point];

/**
 * The cubic segments GraphCanvas draws for an Edge: one curve from source to target, or two
 * curves meeting horizontally at the tie slot when the Edge is tied.
 */
export function getGraphCanvasEdgeCubics(
  source: Point,
  target: Point,
  waypoint?: Point | null,
): GraphCanvasCubic[] {
  if (!waypoint) {
    return [getGraphCanvasHorizontalCubic(source, target)];
  }
  return [
    getGraphCanvasHorizontalCubic(source, waypoint),
    getGraphCanvasHorizontalCubic(waypoint, target),
  ];
}

function getGraphCanvasHorizontalCubic(source: Point, target: Point): GraphCanvasCubic {
  const handle = getGraphCanvasEdgeCurveHandle(source, target);
  return [
    source,
    { x: source.x + handle, y: source.y },
    { x: target.x - handle, y: target.y },
    target,
  ];
}

/** SVG path data for cubic segments. */
export function getGraphCanvasCubicsPath(cubics: readonly GraphCanvasCubic[]) {
  return cubics
    .map(
      ([start, first, second, end], index) =>
        `${index === 0 ? `M ${start.x} ${start.y} ` : ""}C ${first.x} ${first.y}, ${second.x} ${second.y}, ${end.x} ${end.y}`,
    )
    .join(" ");
}

/**
 * Culling bounds of an Edge's rendered path: the curve bounds of each segment, so a tied Edge
 * whose endpoints are both off-screen still renders where its route crosses the viewport.
 */
export function getGraphCanvasRoutedEdgeCurveBounds(
  source: Point,
  target: Point,
  waypoint?: Point | null,
): GraphEditorBounds {
  if (!waypoint) {
    return getGraphCanvasEdgeCurveBounds(source, target);
  }
  const first = getGraphCanvasEdgeCurveBounds(source, waypoint);
  const second = getGraphCanvasEdgeCurveBounds(waypoint, target);
  const minX = Math.min(first.x, second.x);
  const minY = Math.min(first.y, second.y);
  const maxX = Math.max(first.x + first.width, second.x + second.width);
  const maxY = Math.max(first.y + first.height, second.y + second.height);
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

const strokeSamplesPerCubic = 24;

/** The point at `t` (0 to 1) on one cubic segment. */
export function getGraphCanvasCubicPoint(
  [start, first, second, end]: GraphCanvasCubic,
  t: number,
): Point {
  const inverse = 1 - t;
  const a = inverse * inverse * inverse;
  const b = 3 * inverse * inverse * t;
  const c = 3 * inverse * t * t;
  const d = t * t * t;
  return {
    x: a * start.x + b * first.x + c * second.x + d * end.x,
    y: a * start.y + b * first.y + c * second.y + d * end.y,
  };
}

function getSegmentIntersection(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
  const denominator = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
  if (denominator === 0) {
    return null;
  }
  const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denominator;
  const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denominator;
  if (ua < 0 || ua > 1 || ub < 0 || ub > 1) {
    return null;
  }
  return { x: p1.x + ua * (p2.x - p1.x), y: p1.y + ua * (p2.y - p1.y) };
}

/** Where a straight stroke first crosses an Edge's rendered path, if it does. */
export function getGraphCanvasStrokeCrossing(
  stroke: { start: Point; end: Point },
  cubics: readonly GraphCanvasCubic[],
): Point | null {
  const length = Math.hypot(stroke.end.x - stroke.start.x, stroke.end.y - stroke.start.y);
  if (length < graphCanvasWireTieStrokeMinLength) {
    return null;
  }
  const minX = Math.min(stroke.start.x, stroke.end.x);
  const maxX = Math.max(stroke.start.x, stroke.end.x);
  const minY = Math.min(stroke.start.y, stroke.end.y);
  const maxY = Math.max(stroke.start.y, stroke.end.y);
  for (const cubic of cubics) {
    // The control-point hull bounds the curve: skip curves the stroke cannot reach.
    const xs = cubic.map((point) => point.x);
    const ys = cubic.map((point) => point.y);
    if (
      Math.max(...xs) < minX ||
      Math.min(...xs) > maxX ||
      Math.max(...ys) < minY ||
      Math.min(...ys) > maxY
    ) {
      continue;
    }
    let previous = cubic[0];
    for (let sample = 1; sample <= strokeSamplesPerCubic; sample += 1) {
      const next = getGraphCanvasCubicPoint(cubic, sample / strokeSamplesPerCubic);
      const crossing = getSegmentIntersection(stroke.start, stroke.end, previous, next);
      if (crossing) {
        return crossing;
      }
      previous = next;
    }
  }
  return null;
}

/**
 * The tie a stroke would create: the crossed Edges ordered along the stroke's vertical extent
 * (then by document order), placed at the mean crossing point, rounded to whole graph units.
 */
export function planGraphCanvasWireTieFromStroke(
  stroke: { start: Point; end: Point },
  edges: ReadonlyArray<{ id: string; cubics: readonly GraphCanvasCubic[] }>,
): { edgeIds: string[]; position: Point } | null {
  const crossings = edges.flatMap((edge, order) => {
    const point = getGraphCanvasStrokeCrossing(stroke, edge.cubics);
    return point ? [{ edgeId: edge.id, point, order }] : [];
  });
  if (crossings.length === 0) {
    return null;
  }
  crossings.sort((left, right) => left.point.y - right.point.y || left.order - right.order);
  return {
    edgeIds: crossings.map((crossing) => crossing.edgeId),
    position: {
      x: Math.round(
        crossings.reduce((sum, crossing) => sum + crossing.point.x, 0) / crossings.length,
      ),
      y: Math.round(
        crossings.reduce((sum, crossing) => sum + crossing.point.y, 0) / crossings.length,
      ),
    },
  };
}

/**
 * Default placement for a tie created from a command: the mean midpoint of the members' ports,
 * with members ordered by that midpoint's height (then by the given order).
 */
export function planGraphCanvasWireTieFromEndpoints(
  members: ReadonlyArray<{ id: string; source: Point; target: Point }>,
): { edgeIds: string[]; position: Point } | null {
  if (members.length === 0) {
    return null;
  }
  const midpoints = members.map((member, order) => ({
    edgeId: member.id,
    order,
    point: {
      x: (member.source.x + member.target.x) / 2,
      y: (member.source.y + member.target.y) / 2,
    },
  }));
  const position = {
    x: Math.round(midpoints.reduce((sum, entry) => sum + entry.point.x, 0) / midpoints.length),
    y: Math.round(midpoints.reduce((sum, entry) => sum + entry.point.y, 0) / midpoints.length),
  };
  midpoints.sort((left, right) => left.point.y - right.point.y || left.order - right.order);
  return { edgeIds: midpoints.map((entry) => entry.edgeId), position };
}

const graphCanvasWireTieKeys = new Set([
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "Delete",
  "Backspace",
]);

/**
 * True when a focused wire tie owns this key (arrows move it, Delete/Backspace remove it). Hosts
 * that capture editor hotkeys above the canvas skip these, so the tie, not the selection, acts.
 */
export function isGraphCanvasWireTieKeyboardEvent(event: {
  key: string;
  target: EventTarget | null;
}) {
  return (
    graphCanvasWireTieKeys.has(event.key) &&
    event.target instanceof Element &&
    event.target.closest("[data-slot='workflow-builder-wire-tie-frame']") !== null
  );
}

/** One rendered Edge: its path, its ends, and the tie slot it is routed through. */
export type GraphCanvasEdgeGeometry = {
  line: { path: string };
  sourcePoint: GraphCanvasPoint;
  targetPoint: GraphCanvasPoint;
  cubics: GraphCanvasCubic[];
  route?: GraphCanvasWireTieRoute;
};

export function getGraphCanvasEdgeGeometry(
  sourcePoint: GraphCanvasPoint,
  targetPoint: GraphCanvasPoint,
  route: GraphCanvasWireTieRoute | undefined,
): GraphCanvasEdgeGeometry {
  const cubics = getGraphCanvasEdgeCubics(sourcePoint, targetPoint, route?.point);
  return {
    line: { path: getGraphCanvasCubicsPath(cubics) },
    sourcePoint,
    targetPoint,
    cubics,
    ...(route ? { route } : {}),
  };
}
