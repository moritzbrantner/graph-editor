import type { GraphCanvasPoint } from "./types";

/** The curve GraphCanvas draws between two points, leaving and arriving horizontally. */

/** Short edges still leave their ports visibly horizontal. */
const minimumHandleLength = 48;

/** How far the curve's control points sit from its ends. */
export function getGraphCanvasEdgeCurveHandle(source: GraphCanvasPoint, target: GraphCanvasPoint) {
  return Math.max(minimumHandleLength, Math.abs(target.x - source.x) / 2);
}

/** SVG path data for the curve. */
export function getGraphCanvasEdgeCurvePath(source: GraphCanvasPoint, target: GraphCanvasPoint) {
  const handle = getGraphCanvasEdgeCurveHandle(source, target);
  return `M ${source.x} ${source.y} C ${source.x + handle} ${source.y}, ${target.x - handle} ${target.y}, ${target.x} ${target.y}`;
}
