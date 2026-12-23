"use client";

import * as React from "react";

import {
  type GraphEditorSelectionItem,
  type GraphEditorSelectionMode,
  replaceGraphEditorSelection,
  updateGraphEditorSelection,
} from "../../../core";
import type { GraphCanvasInteractionController } from "../interaction-controller";
import { getGraphCanvasSelectionMode, type GraphCanvasSelectionDocument } from "../selection";
import type { GraphCanvasEdge, GraphCanvasNodeData, GraphCanvasProps } from "../types";
import { useGraphCanvasInteractionSelector } from "./useGraphCanvasInteractionSelector";

export type GraphCanvasSelectionModel = ReturnType<typeof useGraphCanvasSelection>;

/** The rendered selection, and how pointer and keyboard activation change it. */
export function useGraphCanvasSelection({
  interaction,
  selectionDocument,
  selectionMode,
  onNodePointerSelect,
}: Pick<GraphCanvasProps, "selectionMode" | "onNodePointerSelect"> & {
  interaction: GraphCanvasInteractionController;
  selectionDocument: GraphCanvasSelectionDocument;
}) {
  const currentSelection = useGraphCanvasInteractionSelector(interaction, "selection", (current) =>
    current.getSelection(),
  );
  const currentSelectedNodeIds = currentSelection.nodeIds;
  const currentSelectedEdgeIds = currentSelection.edgeIds;
  const currentSelectedGroupIds = currentSelection.groupIds ?? [];
  const currentSelectedNodeId =
    currentSelection.primary?.type === "node"
      ? currentSelection.primary.id
      : (currentSelectedNodeIds.at(-1) ?? null);
  const currentSelectedEdgeId =
    currentSelection.primary?.type === "edge"
      ? currentSelection.primary.id
      : (currentSelectedEdgeIds.at(-1) ?? null);
  const currentSelectedGroupId =
    currentSelection.primary?.type === "group"
      ? currentSelection.primary.id
      : (currentSelectedGroupIds.at(-1) ?? null);
  // Controlled and uncontrolled selections share the controller's single commit path.
  const commitSelectionState = interaction.commitSelection;

  const getSelectionModeFromEvent = (
    event: Pick<React.PointerEvent | React.MouseEvent, "ctrlKey" | "metaKey" | "shiftKey">,
  ) => getGraphCanvasSelectionMode(event, selectionMode);

  const selectItem = React.useCallback(
    (
      item: GraphEditorSelectionItem,
      mode: GraphEditorSelectionMode = "replace",
      selection = currentSelection,
    ) => {
      commitSelectionState(updateGraphEditorSelection(selectionDocument, selection, item, mode));
    },
    [commitSelectionState, currentSelection, selectionDocument],
  );

  const selectEdge = React.useCallback(
    (edge: GraphCanvasEdge, mode: GraphEditorSelectionMode = "replace") => {
      selectItem({ type: "edge", id: edge.id }, mode);
    },
    [selectItem],
  );

  /** What selecting `node` by pointer selects: the node, or what `onNodePointerSelect` maps it to. */
  const getNodePointerSelectionItem = React.useCallback(
    (node: GraphCanvasNodeData): GraphEditorSelectionItem | null => {
      const pointerSelection = onNodePointerSelect?.(node.id);
      if (pointerSelection === undefined) {
        return { type: "node", id: node.id };
      }
      return pointerSelection?.type === "node" ||
        pointerSelection?.type === "edge" ||
        pointerSelection?.type === "group"
        ? { type: pointerSelection.type, id: pointerSelection.id }
        : null;
    },
    [onNodePointerSelect],
  );

  /** Keyboard activation of a node's select button; pointer presses go through the press. */
  const selectNodeFromKeyboard = React.useCallback(
    (node: GraphCanvasNodeData) => {
      commitSelectionState(
        replaceGraphEditorSelection(selectionDocument, getNodePointerSelectionItem(node)),
      );
    },
    [commitSelectionState, getNodePointerSelectionItem, selectionDocument],
  );
  return {
    commitSelectionState,
    currentSelectedEdgeId,
    currentSelectedEdgeIds,
    currentSelectedGroupId,
    currentSelectedGroupIds,
    currentSelectedNodeId,
    currentSelectedNodeIds,
    currentSelection,
    getNodePointerSelectionItem,
    getSelectionModeFromEvent,
    selectEdge,
    selectItem,
    selectNodeFromKeyboard,
  };
}
