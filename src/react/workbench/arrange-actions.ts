"use client";

import * as React from "react";

import type { GraphEditorDocument, GraphEditorSelectionState } from "../../core";
import {
  createGraphEditorAlignOperation,
  createGraphEditorLayoutOperation,
} from "../../operations";
import { alignGraphEditorItems, type GraphEditorAlignMode } from "../../spatial";
import { graphWorkbenchCanvasLayoutOptions } from "./document-helpers";
import type { GraphWorkbenchEditContext } from "./runtime-state";
import type { GraphWorkbenchProps } from "./types";

/** Automatic layout and alignment. */
export function useGraphWorkbenchArrangeActions<TNodeData, TEdgeData, TPortType>({
  readLatest,
  dispatch,
  commitDocument,
  readOnly,
  layoutDocument,
  layoutOptions,
}: Pick<GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>, "layoutDocument" | "layoutOptions"> &
  GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType>) {
  const autoLayout = React.useCallback(() => {
    if (readOnly) {
      return;
    }

    const { document, selection } = readLatest();
    // Two or more selected nodes arrange only the selection; everything else stays anchored.
    const selectedNodeIds = getGraphWorkbenchLayoutSelectionNodeIds(document, selection);
    const nodeIds = selectedNodeIds.length >= 2 ? selectedNodeIds : undefined;

    if (layoutDocument) {
      commitDocument(layoutDocument(document, nodeIds ? { nodeIds } : undefined));
      return;
    }

    dispatch(
      createGraphEditorLayoutOperation<TNodeData, TEdgeData, TPortType>({
        direction: "right",
        nodeSeparation: 80,
        rankSeparation: 120,
        ...layoutOptions,
        ...(nodeIds ? { nodeIds } : {}),
        selectionBefore: selection,
        selectionAfter: selection,
      }),
    );
  }, [commitDocument, dispatch, layoutDocument, layoutOptions, readLatest, readOnly]);

  const alignSelection = React.useCallback(
    (mode: GraphEditorAlignMode) => {
      if (readOnly) {
        return;
      }
      const { document, selection } = readLatest();
      const options = {
        nodeIds: selection.nodeIds,
        groupIds: selection.groupIds ?? [],
        pinnedNodeIds: layoutOptions?.pinnedNodeIds ?? [],
        // The geometry GraphCanvas draws the workbench with, so aligned edges line up on screen.
        layoutOptions: graphWorkbenchCanvasLayoutOptions,
      };
      // Nothing to move records no empty undo step.
      if (alignGraphEditorItems(document, mode, options).changedNodeIds.length === 0) {
        return;
      }
      dispatch(
        createGraphEditorAlignOperation<TNodeData, TEdgeData, TPortType>(mode, {
          ...options,
          selectionBefore: selection,
          selectionAfter: selection,
        }),
      );
    },
    [dispatch, layoutOptions?.pinnedNodeIds, readLatest, readOnly],
  );

  return { alignSelection, autoLayout };
}

/** The selected nodes and the members of selected groups, in document order. */
export function getGraphWorkbenchLayoutSelectionNodeIds(
  document: GraphEditorDocument<any, any, any>,
  selection: GraphEditorSelectionState,
) {
  const ids = new Set(selection.nodeIds);
  const groupIds = new Set(selection.groupIds ?? []);
  for (const group of document.groups ?? []) {
    if (groupIds.has(group.id)) {
      group.nodeIds.forEach((nodeId) => ids.add(nodeId));
    }
  }
  return ids.size === 0
    ? []
    : document.nodes.flatMap((node) => (ids.has(node.id) ? [node.id] : []));
}
