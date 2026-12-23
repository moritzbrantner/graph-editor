"use client";

import * as React from "react";

import {
  getGraphCanvasInteractionPinnedNodeIds,
  type GraphCanvasConnectionDragStructure,
  type GraphCanvasInteractionController,
} from "../interaction-controller";
import {
  getGraphCanvasDetailLevel,
  getGraphCanvasNodeDetailLevel,
  type GraphCanvasDetailLevel,
  resolveGraphCanvasSemanticZoom,
} from "../semantic-zoom";
import type { GraphCanvasNodeData, GraphCanvasProps, PendingConnection } from "../types";
import { useGraphCanvasInteractionSelector } from "./useGraphCanvasInteractionSelector";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";

/** The canvas's detail level, following the zoom (#160). */
export function useGraphCanvasDetailLevel(
  interaction: GraphCanvasInteractionController,
  semanticZoom: GraphCanvasProps["semanticZoom"],
  onDetailLevelChange: GraphCanvasProps["onDetailLevelChange"],
) {
  // Semantic zoom (#160): the canvas detail level follows the zoom with hysteresis, so the level
  // holds while the zoom rests near a threshold. The box keeps the last level for the selector.
  const requestedSemanticZoom = resolveGraphCanvasSemanticZoom(semanticZoom);
  const resolvedSemanticZoom = React.useMemo(
    () => requestedSemanticZoom,
    // Only the resolved values matter, not the identity of an inline options object.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [
      requestedSemanticZoom.enabled,
      requestedSemanticZoom.labelsZoom,
      requestedSemanticZoom.fullZoom,
      requestedSemanticZoom.hysteresis,
    ],
  );
  const [detailLevelBox] = React.useState(() => ({
    current: null as GraphCanvasDetailLevel | null,
  }));
  const canvasDetailLevel = useGraphCanvasInteractionSelector(
    interaction,
    "viewport",
    React.useCallback(
      (current: typeof interaction) => {
        const level = getGraphCanvasDetailLevel(
          current.getViewport().zoom,
          resolvedSemanticZoom,
          detailLevelBox.current,
        );
        detailLevelBox.current = level;
        return level;
      },
      [detailLevelBox, resolvedSemanticZoom],
    ),
  );
  const onDetailLevelChangeRef = React.useRef(onDetailLevelChange);
  onDetailLevelChangeRef.current = onDetailLevelChange;
  const reportedDetailLevelRef = React.useRef(canvasDetailLevel);
  React.useEffect(() => {
    if (reportedDetailLevelRef.current !== canvasDetailLevel) {
      reportedDetailLevelRef.current = canvasDetailLevel;
      onDetailLevelChangeRef.current?.(canvasDetailLevel);
    }
  }, [canvasDetailLevel]);
  return { resolvedSemanticZoom, canvasDetailLevel };
}

/** Each rendered node's own detail level: the canvas's, the host's choice, or a revealed one. */
export function useGraphCanvasNodeDetailLevels({
  canvasDetailLevel,
  getNodeDetailLevel,
  renderedNodes,
  focusedNodeId,
  pendingConnection,
  connectionDrag,
  connectionHoverNodeId,
  workRef,
}: Pick<GraphCanvasProps, "getNodeDetailLevel"> & {
  canvasDetailLevel: GraphCanvasDetailLevel;
  renderedNodes: readonly GraphCanvasNodeData[];
  focusedNodeId: string | null;
  pendingConnection: PendingConnection | null;
  connectionDrag: GraphCanvasConnectionDragStructure | null;
  connectionHoverNodeId: string | null;
  workRef: GraphCanvasRuntime["workRef"];
}) {
  // Nodes drawn in more detail than the canvas level (#160): the focused node in full, so focus
  // and its editing controls stay where they are, and the nodes of a connection gesture (and the
  // node a drag hovers) with their ports, so they can be targeted at any zoom.
  const revealedNodeLevels = React.useMemo(() => {
    const levels = new Map<string, GraphCanvasDetailLevel>();
    for (const nodeId of getGraphCanvasInteractionPinnedNodeIds({
      nodeDrag: null,
      focusedNodeId: null,
      keyboardTargetNodeId: null,
      pending: pendingConnection,
      drag: connectionDrag,
    })) {
      levels.set(nodeId, "labels");
    }
    if (connectionHoverNodeId) levels.set(connectionHoverNodeId, "labels");
    if (focusedNodeId) levels.set(focusedNodeId, "full");
    return levels;
  }, [connectionDrag, connectionHoverNodeId, focusedNodeId, pendingConnection]);
  return React.useMemo(() => {
    const levels = new Map<string, GraphCanvasDetailLevel>();
    let ports = 0;
    for (const node of renderedNodes) {
      const level = getGraphCanvasNodeDetailLevel(
        canvasDetailLevel,
        getNodeDetailLevel?.(node, canvasDetailLevel),
        revealedNodeLevels.get(node.id),
      );
      levels.set(node.id, level);
      if (level !== "overview") {
        ports += (node.inputs?.length ?? 0) + (node.outputs?.length ?? 0);
      }
    }
    if (workRef.current) {
      workRef.current.nodeDetailPlans += 1;
      workRef.current.portsRendered += ports;
    }
    return levels;
  }, [canvasDetailLevel, getNodeDetailLevel, renderedNodes, revealedNodeLevels]);
}
