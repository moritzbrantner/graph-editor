"use client";

import {
  clearGraphEditorSelection,
  foldGraphEditorSelectionIntoCollapsedGroups,
  partitionGraphEditorEdgesForRemoval,
} from "../../../core";
import type { GraphCanvasProps } from "../types";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

/** Deletes what is selected, from the keyboard or the toolbar; returns the command. */
export function useGraphCanvasDeleteSelection({
  nodes,
  edges,
  readOnly,
  onNodesChange,
  onEdgesChange,
  onConnectionDelete,
  onConnectionDisconnect,
  collapseMembership,
  selection: { commitSelectionState, currentSelection },
}: Pick<
  GraphCanvasProps,
  | "nodes"
  | "edges"
  | "readOnly"
  | "onNodesChange"
  | "onEdgesChange"
  | "onConnectionDelete"
  | "onConnectionDisconnect"
> & {
  collapseMembership: GraphCanvasNodeScene["collapseMembership"];
  selection: GraphCanvasSelectionModel;
}) {
  /**
   * Removes every selected node and Edge once, with the Edges of the removed nodes (#238), and
   * reports each removed Edge. The one path for one item and for many.
   */
  const deleteSelection = () => {
    if (readOnly) {
      return;
    }
    // Hidden members of a collapsed group (#162) are never deleted from the keyboard.
    const actionable = collapseMembership
      ? foldGraphEditorSelectionIntoCollapsedGroups(currentSelection, collapseMembership)
      : currentSelection;
    const nodeIds = new Set(actionable.nodeIds);
    const edgeIds = new Set(actionable.edgeIds);
    const remainingNodes = nodes.filter((node) => !nodeIds.has(node.id));
    const { kept, removed } = partitionGraphEditorEdgesForRemoval(edges, { nodeIds, edgeIds });
    if (remainingNodes.length === nodes.length && removed.length === 0) {
      return;
    }

    if (remainingNodes.length < nodes.length) {
      onNodesChange?.(remainingNodes);
    }
    // A host with `onConnectionDelete` removes the selected Edges itself, one by one. The Edges
    // that only go with their node are one change, and it names what stays, so it cannot bring a
    // selected Edge back.
    const selectedEdges = removed.filter((edge) => edgeIds.has(edge.id));
    if (onConnectionDelete) {
      selectedEdges.forEach((edge) => onConnectionDelete(edge, "edge-delete"));
    }
    if (onConnectionDelete ? removed.length > selectedEdges.length : removed.length > 0) {
      onEdgesChange?.(kept);
    }
    removed.forEach((edge) =>
      onConnectionDisconnect?.(edge, edgeIds.has(edge.id) ? "edge-delete" : "node-delete"),
    );
    commitSelectionState(clearGraphEditorSelection());
  };
  return deleteSelection;
}
