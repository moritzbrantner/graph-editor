"use client";

import * as React from "react";

import { planGraphEditorWireTieForEdges } from "../../core";
import { createGraphEditorWireTieOperation } from "../../operations";
import { getWorkflowEdgeEndpointPoint } from "../graph-canvas/port-geometry";
import type { GraphCanvasNodeData } from "../graph-canvas/types";
import { planGraphCanvasWireTieFromEndpoints } from "../graph-canvas/wire-ties";
import { graphWorkbenchCanvasLayoutOptions } from "./document-helpers";
import type { GraphWorkbenchEditContext } from "./runtime-state";

/** Tying the selected Edges together and untying them (#83). */
export function useGraphWorkbenchWireTieActions<TNodeData, TEdgeData, TPortType>({
  readLatest,
  dispatch,
  readOnly,
}: Omit<GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType>, "commitDocument">) {
  const tieSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    if (readOnly || selection.edgeIds.length === 0) {
      return;
    }
    // Placement and slot order come from the same port geometry GraphCanvas draws.
    const nodeById = new Map(
      document.nodes.map((node) => [node.id, node as unknown as GraphCanvasNodeData] as const),
    );
    const selectedEdgeIds = new Set(selection.edgeIds);
    const plan = planGraphCanvasWireTieFromEndpoints(
      document.edges
        .filter((edge) => selectedEdgeIds.has(edge.id))
        .map((edge) => ({
          id: edge.id,
          source: getWorkflowEdgeEndpointPoint(
            nodeById,
            edge,
            "source",
            undefined,
            graphWorkbenchCanvasLayoutOptions,
          ),
          target: getWorkflowEdgeEndpointPoint(
            nodeById,
            edge,
            "target",
            undefined,
            graphWorkbenchCanvasLayoutOptions,
          ),
        })),
    );
    const change = plan
      ? planGraphEditorWireTieForEdges(document.wireTies, plan.edgeIds, plan.position)
      : null;
    if (change) {
      dispatch(createGraphEditorWireTieOperation(change, { selectionBefore: selection }));
    }
  }, [dispatch, readLatest, readOnly]);

  const untieSelection = React.useCallback(() => {
    const { selection } = readLatest();
    if (readOnly || selection.edgeIds.length === 0) {
      return;
    }
    dispatch(
      createGraphEditorWireTieOperation(
        { type: "untie", edgeIds: [...selection.edgeIds] },
        { selectionBefore: selection },
      ),
    );
  }, [dispatch, readLatest, readOnly]);

  return { tieSelection, untieSelection };
}
