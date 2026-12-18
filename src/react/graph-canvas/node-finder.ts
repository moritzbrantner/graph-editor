import { graphEditorNodeSearchDefaultLimit, type GraphEditorNodeSearchText } from "../../core";
import type { GraphCanvasNodeData, GraphCanvasNodeFinderOptions } from "./index-core";

/**
 * Marks canvas chrome inside the surface (the node finder and the dependency trace bar, #161):
 * presses there start no canvas gesture, wheels there scroll the chrome, and keys there never move
 * or delete the selection.
 */
export const graphCanvasChromeAttribute = "data-graph-canvas-chrome";

/** Whether `target` is inside canvas chrome such as the node finder or the trace bar. */
export function isGraphCanvasChromeTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest(`[${graphCanvasChromeAttribute}]`));
}

export type GraphCanvasResolvedNodeFinder = {
  enabled: boolean;
  getNodeSearchText?: (node: GraphCanvasNodeData) => GraphEditorNodeSearchText | undefined;
  limit: number;
  focusZoom: number;
};

export const graphCanvasNodeFinderDefaults = {
  enabled: true,
  limit: graphEditorNodeSearchDefaultLimit,
  focusZoom: 1,
} as const;

/** Resolves the `nodeFinder` prop: `true` or omitted is on, `false` off; invalid numbers fall back. */
export function resolveGraphCanvasNodeFinder(
  nodeFinder: boolean | GraphCanvasNodeFinderOptions | undefined,
): GraphCanvasResolvedNodeFinder {
  if (typeof nodeFinder !== "object") {
    return { ...graphCanvasNodeFinderDefaults, enabled: nodeFinder !== false };
  }
  const limit = nodeFinder.limit;
  const focusZoom = nodeFinder.focusZoom;
  return {
    enabled: nodeFinder.enabled !== false,
    ...(nodeFinder.getNodeSearchText ? { getNodeSearchText: nodeFinder.getNodeSearchText } : {}),
    limit:
      limit !== undefined && Number.isFinite(limit) && limit >= 1
        ? Math.floor(limit)
        : graphCanvasNodeFinderDefaults.limit,
    focusZoom:
      focusZoom !== undefined && Number.isFinite(focusZoom) && focusZoom > 0
        ? focusZoom
        : graphCanvasNodeFinderDefaults.focusZoom,
  };
}
