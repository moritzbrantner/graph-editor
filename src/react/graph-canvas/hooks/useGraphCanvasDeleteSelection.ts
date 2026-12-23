"use client";

import {
  clearGraphEditorSelection,
  foldGraphEditorSelectionIntoCollapsedGroups,
} from "../../../core";
import type { GraphCanvasEdge, GraphCanvasNodeData, GraphCanvasProps } from "../types";
import type { GraphCanvasConnections } from "./useGraphCanvasConnections";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

/** Deletes what is selected, from the keyboard or the toolbar; returns the command. */
export function useGraphCanvasDeleteSelection({
  nodes,
  edges,
  readOnly,
  onNodesChange,
  onEdgesChange,
  onConnectionDisconnect,
  collapseMembership,
  selection: {
    commitSelectionState,
    currentSelectedEdgeIds,
    currentSelectedNodeIds,
    currentSelection,
  },
  selectedNode,
  selectedEdge,
  removeEdge,
}: Pick<
  GraphCanvasProps,
  "nodes" | "edges" | "readOnly" | "onNodesChange" | "onEdgesChange" | "onConnectionDisconnect"
> & {
  collapseMembership: GraphCanvasNodeScene["collapseMembership"];
  selection: GraphCanvasSelectionModel;
  selectedNode: GraphCanvasNodeData | undefined;
  selectedEdge: GraphCanvasEdge | undefined;
  removeEdge: GraphCanvasConnections["removeEdge"];
}) {
  const deleteSelection = () => {
    if (readOnly) {
      return;
    }
    // Hidden members of a collapsed group (#162) are never deleted from the keyboard.
    if (
      collapseMembership &&
      (currentSelectedNodeIds.some((nodeId) => collapseMembership.hiddenNodeIds.has(nodeId)) ||
        currentSelectedEdgeIds.some((edgeId) => collapseMembership.hiddenEdgeIds.has(edgeId)))
    ) {
      const actionable = foldGraphEditorSelectionIntoCollapsedGroups(
        currentSelection,
        collapseMembership,
      );
      const nodeIds = new Set(actionable.nodeIds);
      const edgeIds = new Set(actionable.edgeIds);
      if (nodeIds.size === 0 && edgeIds.size === 0) {
        return;
      }
      onNodesChange?.(nodes.filter((node) => !nodeIds.has(node.id)));
      onEdgesChange?.(
        edges.filter(
          (edge) =>
            !edgeIds.has(edge.id) &&
            !nodeIds.has(edge.sourceNodeId) &&
            !nodeIds.has(edge.targetNodeId),
        ),
      );
      commitSelectionState(clearGraphEditorSelection());
      return;
    }

    if (selectedNode) {
      const incidentEdges = edges.filter(
        (edge) => edge.sourceNodeId === selectedNode.id || edge.targetNodeId === selectedNode.id,
      );
      onNodesChange?.(nodes.filter((node) => node.id !== selectedNode.id));
      onEdgesChange?.(
        edges.filter(
          (edge) => edge.sourceNodeId !== selectedNode.id && edge.targetNodeId !== selectedNode.id,
        ),
      );
      incidentEdges.forEach((edge) => onConnectionDisconnect?.(edge, "node-delete"));
      commitSelectionState(clearGraphEditorSelection());
      return;
    }

    if (selectedEdge) {
      removeEdge(selectedEdge, "edge-delete");
      return;
    }

    if (currentSelectedNodeIds.length > 0 || currentSelectedEdgeIds.length > 0) {
      const nodeIds = new Set(currentSelectedNodeIds);
      const edgeIds = new Set(currentSelectedEdgeIds);
      onNodesChange?.(nodes.filter((node) => !nodeIds.has(node.id)));
      onEdgesChange?.(
        edges.filter(
          (edge) =>
            !edgeIds.has(edge.id) &&
            !nodeIds.has(edge.sourceNodeId) &&
            !nodeIds.has(edge.targetNodeId),
        ),
      );
      commitSelectionState(clearGraphEditorSelection());
    }
  };
  return deleteSelection;
}
