import * as React from "react";

import {
  getGraphEditorGroupBounds,
  type GraphEditorSelectionItem,
  type GraphEditorSelectionMode,
  type GraphEditorSelectionState,
} from "../../core";
import type {
  GraphCanvasEdge,
  GraphCanvasGroup,
  GraphCanvasNodeData,
  GraphCanvasPoint,
  GraphCanvasProps,
  GraphCanvasSelection,
} from "./types";

/** Selection as the canvas's props, callbacks and presses express it. */

/** The document parts a selection refers to. */
export type GraphCanvasSelectionDocument = {
  nodes: GraphCanvasNodeData[];
  edges: GraphCanvasEdge[];
  groups: GraphCanvasGroup[];
};

type GraphCanvasSelectionProps = Pick<
  GraphCanvasProps,
  | "selectedNodeId"
  | "selectedEdgeId"
  | "selectedGroupId"
  | "selectedNodeIds"
  | "selectedEdgeIds"
  | "selectedGroupIds"
>;

/** The selection the host controls through the `selected*` props, or undefined without any. */
export function useGraphCanvasControlledSelection({
  selectedNodeId,
  selectedEdgeId,
  selectedGroupId,
  selectedNodeIds,
  selectedEdgeIds,
  selectedGroupIds,
}: GraphCanvasSelectionProps) {
  const externalSelectionProvided =
    selectedNodeIds !== undefined ||
    selectedEdgeIds !== undefined ||
    selectedGroupIds !== undefined ||
    selectedNodeId !== undefined ||
    selectedEdgeId !== undefined ||
    selectedGroupId !== undefined;
  return React.useMemo<GraphEditorSelectionState | undefined>(
    () =>
      externalSelectionProvided
        ? {
            nodeIds: selectedNodeIds
              ? [...selectedNodeIds]
              : selectedNodeId
                ? [selectedNodeId]
                : [],
            edgeIds: selectedEdgeIds
              ? [...selectedEdgeIds]
              : selectedEdgeId
                ? [selectedEdgeId]
                : [],
            groupIds: selectedGroupIds
              ? [...selectedGroupIds]
              : selectedGroupId
                ? [selectedGroupId]
                : [],
            primary:
              selectedNodeIds?.at(-1) || selectedNodeId
                ? ({
                    type: "node",
                    id: selectedNodeIds?.at(-1) ?? selectedNodeId!,
                  } as const)
                : selectedEdgeIds?.at(-1) || selectedEdgeId
                  ? ({
                      type: "edge",
                      id: selectedEdgeIds?.at(-1) ?? selectedEdgeId!,
                    } as const)
                  : selectedGroupIds?.at(-1) || selectedGroupId
                    ? ({
                        type: "group",
                        id: selectedGroupIds?.at(-1) ?? selectedGroupId!,
                      } as const)
                    : undefined,
          }
        : undefined,
    [
      externalSelectionProvided,
      selectedEdgeId,
      selectedEdgeIds,
      selectedGroupId,
      selectedGroupIds,
      selectedNodeId,
      selectedNodeIds,
    ],
  );
}

/** What `onSelectionChange` reports for a selection: its primary item, resolved to its entity. */
export function getGraphCanvasPrimarySelection(
  selection: GraphEditorSelectionState,
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  edges: readonly GraphCanvasEdge[],
): GraphCanvasSelection {
  const primary =
    selection.primary ??
    (selection.nodeIds.at(-1)
      ? ({ type: "node", id: selection.nodeIds.at(-1)! } as const)
      : selection.edgeIds.at(-1)
        ? ({ type: "edge", id: selection.edgeIds.at(-1)! } as const)
        : selection.groupIds?.at(-1)
          ? ({ type: "group", id: selection.groupIds.at(-1)! } as const)
          : null);
  if (!primary) {
    return null;
  }
  if (primary.type === "node") {
    const node = nodeById.get(primary.id);
    return node ? { type: "node", id: primary.id, node } : null;
  }
  if (primary.type === "edge") {
    const edge = edges.find((candidate) => candidate.id === primary.id);
    return edge ? { type: "edge", id: primary.id, edge } : null;
  }
  return { type: "group", id: primary.id };
}

/** How a press or key with these modifiers changes the selection. */
export function getGraphCanvasSelectionMode(
  event: Pick<React.PointerEvent | React.MouseEvent, "ctrlKey" | "metaKey" | "shiftKey">,
  selectionMode: GraphCanvasProps["selectionMode"],
): GraphEditorSelectionMode {
  return selectionMode === "multi" && (event.ctrlKey || event.metaKey)
    ? "toggle"
    : selectionMode === "multi" && event.shiftKey
      ? "extend"
      : "replace";
}

export function isGraphCanvasSelectionItemSelected(
  selection: GraphEditorSelectionState,
  item: GraphEditorSelectionItem,
) {
  const ids =
    item.type === "node"
      ? selection.nodeIds
      : item.type === "edge"
        ? selection.edgeIds
        : (selection.groupIds ?? []);
  return ids.includes(item.id);
}

export function countGraphCanvasSelectionItems(selection: GraphEditorSelectionState) {
  return selection.nodeIds.length + selection.edgeIds.length + (selection.groupIds?.length ?? 0);
}

/** Edge and group selectables for marquee selection; nodes come from the spatial index. */
export function getGraphCanvasMarqueeEdgeAndGroupItems(
  visibleEdges: readonly GraphCanvasEdge[],
  groupBounds: ReturnType<typeof getGraphEditorGroupBounds>,
  /** The edge's endpoints, plus its tie slot when it is tied. */
  getPoints: (edge: GraphCanvasEdge) => readonly GraphCanvasPoint[],
) {
  const edgeItems = visibleEdges.map((edge) => {
    const points = getPoints(edge);
    const minX = Math.min(...points.map((point) => point.x));
    const minY = Math.min(...points.map((point) => point.y));
    const maxX = Math.max(...points.map((point) => point.x));
    const maxY = Math.max(...points.map((point) => point.y));
    return {
      type: "edge" as const,
      id: edge.id,
      bounds: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    };
  });
  return [
    ...edgeItems,
    ...groupBounds.map((group) => ({
      type: "group" as const,
      id: group.groupId,
      bounds: group.bounds,
    })),
  ];
}
