import { maxGraphNodeDetailLevel, type GraphNodeDetailLevel } from "../nodes/index-core";

/**
 * Semantic zoom (#160): how much of each node `GraphCanvas` draws at the current zoom.
 *
 * - `overview` (below `labelsZoom`): graph structure and node identity. Node shells with tone,
 *   selection, status and a label that stays legible; edges keep a readable stroke.
 * - `labels` (from `labelsZoom`): headers, labels and ports, so connections can be read and made.
 * - `full` (from `fullZoom`): everything, including inline settings (node bodies, port content and
 *   minimized content).
 *
 * Levels never change geometry: every node keeps the size and port anchors of
 * `getGraphEditorNodeGeometry`, so edges, hit testing, snapping, bounds and the minimap are the
 * same at every level, and a level change moves nothing. Manual minimize/restore is a separate,
 * persisted presentation that applies at every level.
 */
export type GraphCanvasDetailLevel = GraphNodeDetailLevel;

export type GraphCanvasSemanticZoomOptions = {
  /** Default true. When false, every node is drawn at `full` detail at every zoom. */
  enabled?: boolean;
  /** Zoom from which nodes show labels and ports; below it they show the overview (0.6). */
  labelsZoom?: number;
  /** Zoom from which nodes show inline settings (0.75). */
  fullZoom?: number;
  /**
   * How far (in zoom) past a threshold the zoom must move before the level changes back (0.03),
   * so a zoom resting on a threshold, or a jittery pinch, never flips the level back and forth.
   */
  hysteresis?: number;
};

/** `true`/`undefined` for the default thresholds, `false` to turn it off, or options. */
export type GraphCanvasSemanticZoom = boolean | GraphCanvasSemanticZoomOptions;

export type GraphCanvasResolvedSemanticZoom = Required<GraphCanvasSemanticZoomOptions>;

/** Default semantic zoom thresholds. */
export const graphCanvasSemanticZoomDefaults: Readonly<GraphCanvasResolvedSemanticZoom> = {
  enabled: true,
  labelsZoom: 0.6,
  fullZoom: 0.75,
  hysteresis: 0.03,
};

function positiveOr(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * Fills in defaults and repairs invalid values: thresholds must be positive and `labelsZoom` never
 * exceeds `fullZoom` (equal thresholds skip the `labels` level).
 */
export function resolveGraphCanvasSemanticZoom(
  option: GraphCanvasSemanticZoom | undefined,
): GraphCanvasResolvedSemanticZoom {
  if (option === false) {
    return { ...graphCanvasSemanticZoomDefaults, enabled: false };
  }
  const options = option === true || option === undefined ? {} : option;
  const fullZoom = positiveOr(options.fullZoom, graphCanvasSemanticZoomDefaults.fullZoom);
  const labelsZoom = Math.min(
    positiveOr(options.labelsZoom, Math.min(graphCanvasSemanticZoomDefaults.labelsZoom, fullZoom)),
    fullZoom,
  );
  const hysteresis =
    typeof options.hysteresis === "number" &&
    Number.isFinite(options.hysteresis) &&
    options.hysteresis >= 0
      ? options.hysteresis
      : graphCanvasSemanticZoomDefaults.hysteresis;
  return { enabled: options.enabled !== false, labelsZoom, fullZoom, hysteresis };
}

/** The zoom range `[lower, upper)` of a level without hysteresis. */
function getLevelRange(
  level: GraphCanvasDetailLevel,
  { labelsZoom, fullZoom }: GraphCanvasResolvedSemanticZoom,
): [number, number] {
  if (level === "full") return [fullZoom, Infinity];
  if (level === "labels") return [labelsZoom, fullZoom];
  return [-Infinity, labelsZoom];
}

/**
 * The canvas detail level at `zoom`. Pass the `previous` level for stable transitions: the
 * previous level holds while the zoom stays within `hysteresis` of its range, so the level only
 * changes once the zoom has clearly crossed a threshold. Without a previous level, the thresholds
 * decide alone. A non-finite or non-positive zoom keeps the previous level.
 */
export function getGraphCanvasDetailLevel(
  zoom: number,
  semanticZoom: GraphCanvasResolvedSemanticZoom,
  previous?: GraphCanvasDetailLevel | null,
): GraphCanvasDetailLevel {
  if (!semanticZoom.enabled) {
    return "full";
  }
  if (!Number.isFinite(zoom) || zoom <= 0) {
    return previous ?? "full";
  }
  const next =
    zoom >= semanticZoom.fullZoom
      ? "full"
      : zoom >= semanticZoom.labelsZoom
        ? "labels"
        : "overview";
  if (!previous || previous === next) {
    return next;
  }
  const [lower, upper] = getLevelRange(previous, semanticZoom);
  return zoom >= lower - semanticZoom.hysteresis && zoom < upper + semanticZoom.hysteresis
    ? previous
    : next;
}

/**
 * The level one node is drawn at: the canvas level, adjusted per node by the host's
 * `getNodeDetailLevel` strategy, then raised to `revealed` for nodes that interaction needs in
 * more detail (focus, connection gestures). Raising never lowers a level.
 */
export function getGraphCanvasNodeDetailLevel(
  canvasLevel: GraphCanvasDetailLevel,
  hostLevel: GraphCanvasDetailLevel | undefined,
  revealed: GraphCanvasDetailLevel | undefined,
): GraphCanvasDetailLevel {
  const level = hostLevel ?? canvasLevel;
  return revealed ? maxGraphNodeDetailLevel(level, revealed) : level;
}
