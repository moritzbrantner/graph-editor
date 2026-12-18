import type { GraphEditorBounds } from "../../core";

/**
 * Viewport placement for graph bounds. `GraphCanvas` fits the whole graph (Fit view) and brings a
 * found node into view (#161) through this one helper, so both respect the same zoom limits and
 * padding rules. Host chrome such as `GraphWorkbench`'s toolbar reaches the canvas's own zoom and
 * Fit view through `GraphCanvasViewportControl` (#206) instead of placing the viewport itself.
 */

/**
 * The canvas's viewport commands, handed to a host through `GraphCanvas` `viewportControlRef`.
 * Both commit through the canvas's one viewport transition, so a controlled host receives them in
 * `onViewportChange` like a pan or wheel zoom.
 */
export type GraphCanvasViewportControl = {
  /**
   * Zooms to `zoom` (clamped to `minZoom`/`maxZoom`), keeping the graph point at the middle of the
   * visible surface in place, as the canvas toolbar's zoom buttons do.
   */
  zoomTo: (zoom: number) => void;
  /**
   * Fits the visible graph (nodes, group frames or collapsed group cards, wire ties and notes)
   * into the visible surface with padding, within `minZoom` and `maxZoom`, as the canvas
   * toolbar's Fit view.
   */
  fitView: () => void;
  /**
   * The graph area the surface currently shows, in graph coordinates, or null before it has a
   * size. A host places new content in view with it, such as a new note (#218).
   */
  getVisibleBounds?: () => GraphEditorBounds | null;
};

/** The visible part of the canvas surface, in surface pixels (the scroll offset included). */
export type GraphCanvasViewportArea = {
  width: number;
  height: number;
  scrollLeft?: number;
  scrollTop?: number;
};

export type GraphCanvasViewportForBoundsOptions = {
  minZoom: number;
  maxZoom: number;
  /** Screen pixels kept free around the bounds. Default 48. */
  padding?: number;
  /**
   * The zoom to use when the padded bounds fit at it. Without it, the zoom fits the padded bounds
   * to the area. Either way the result stays within `minZoom` and `maxZoom`.
   */
  zoom?: number;
  /** `start` puts the bounds at the padded top-left corner; `center` centers them. Default `start`. */
  align?: "start" | "center";
};

/** The smallest bounds holding every one of `boxes`, or `null` when there are none. */
export function getGraphCanvasBoundsUnion(
  boxes: Iterable<GraphEditorBounds>,
): GraphEditorBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const box of boxes) {
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  }
  return minX <= maxX && minY <= maxY
    ? { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
    : null;
}

/** The default padding of `getGraphCanvasViewportForBounds`. */
export const graphCanvasViewportPadding = 48;

/**
 * The viewport that shows `bounds` (graph coordinates) in `area`. Bounds larger than the area at
 * `minZoom` are centered (or start-aligned) and overflow equally, so the part in view is the
 * bounds' middle (or corner) rather than empty canvas.
 */
export function getGraphCanvasViewportForBounds(
  bounds: GraphEditorBounds,
  area: GraphCanvasViewportArea,
  {
    minZoom,
    maxZoom,
    padding = graphCanvasViewportPadding,
    zoom,
    align = "start",
  }: GraphCanvasViewportForBoundsOptions,
) {
  // `padding` is in screen pixels at every zoom, so it comes off the area, not onto the bounds.
  const fitZoom = Math.min(
    Math.max(area.width - padding * 2, 1) / Math.max(bounds.width, 1),
    Math.max(area.height - padding * 2, 1) / Math.max(bounds.height, 1),
  );
  const nextZoom = Math.min(
    maxZoom,
    Math.max(minZoom, zoom === undefined ? fitZoom : Math.min(zoom, fitZoom)),
  );
  const left = area.scrollLeft ?? 0;
  const top = area.scrollTop ?? 0;
  if (align === "center") {
    return {
      x: Math.round(left + area.width / 2 - (bounds.x + bounds.width / 2) * nextZoom),
      y: Math.round(top + area.height / 2 - (bounds.y + bounds.height / 2) * nextZoom),
      zoom: nextZoom,
    };
  }
  return {
    x: Math.round(left + padding - bounds.x * nextZoom),
    y: Math.round(top + padding - bounds.y * nextZoom),
    zoom: nextZoom,
  };
}

/**
 * Whether `bounds` (graph coordinates) lie inside `area` at `viewport` with `padding` screen pixels
 * to spare, so bringing them into view needs no pan.
 */
export function isGraphCanvasBoundsInView(
  bounds: GraphEditorBounds,
  viewport: { x: number; y: number; zoom: number },
  area: GraphCanvasViewportArea,
  padding = 0,
) {
  const left = viewport.x + bounds.x * viewport.zoom - (area.scrollLeft ?? 0);
  const top = viewport.y + bounds.y * viewport.zoom - (area.scrollTop ?? 0);
  return (
    left >= padding &&
    top >= padding &&
    left + bounds.width * viewport.zoom <= area.width - padding &&
    top + bounds.height * viewport.zoom <= area.height - padding
  );
}
