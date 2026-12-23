"use client";

import * as React from "react";

import type { GraphEditorNode, GraphEditorNodeTemplate } from "../../core";
import { getGraphEditorNodeSize } from "../../node-metrics";
import {
  createGraphEditorAddNodeOperation,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorRemoveSelectionOperation,
} from "../../operations";
import type { GraphWorkbenchPaletteItem } from "../palette-model";
import { getFirstValidGraphWorkbenchConnection, useGraphWorkbenchConnections } from "./connections";
import {
  createGraphWorkbenchNodeId,
  emptySelection,
  normalizeGraphWorkbenchDocument,
  selectionFromPasteResult,
} from "./document-helpers";
import type { GraphWorkbenchEditContext } from "./runtime-state";
import type { GraphWorkbenchProps } from "./types";

/** Adding nodes from templates, and duplicating or removing the selection. */
export function useGraphWorkbenchNodeActions<TNodeData, TEdgeData, TPortType>({
  readLatest,
  dispatch,
  commitDocument,
  readOnly,
  filteredItems,
  getViewportCenterPosition,
  connectionValidationOptions,
  createEdge,
  connectDocument: customConnectDocument,
  normalizeDocument,
  duplicateSelection: customDuplicateSelection,
  removeSelection,
}: Pick<
  GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>,
  | "connectionValidationOptions"
  | "createEdge"
  | "connectDocument"
  | "normalizeDocument"
  | "duplicateSelection"
  | "removeSelection"
> &
  GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType> & {
    /** The templates an append without a named one tries, in order. */
    filteredItems: readonly GraphWorkbenchPaletteItem<TNodeData>[];
    getViewportCenterPosition: () => { x: number; y: number };
  }) {
  const addTemplateNode = React.useCallback(
    (template: GraphWorkbenchPaletteItem<TNodeData>, position = getViewportCenterPosition()) => {
      if (readOnly) {
        return;
      }

      const id = createGraphWorkbenchNodeId(template.id, readLatest().document);
      dispatch(
        createGraphEditorAddNodeOperation<TNodeData, TEdgeData, TPortType>({
          template: template as GraphEditorNodeTemplate<TNodeData, TPortType>,
          id,
          position,
          selectionAfter: { nodeIds: [id], edgeIds: [], primary: { type: "node", id } },
        }),
      );
    },
    [dispatch, getViewportCenterPosition, readLatest, readOnly],
  );

  const { getConnectionValidity, connectDocument } = useGraphWorkbenchConnections<
    TNodeData,
    TEdgeData,
    TPortType
  >({
    connectionValidationOptions,
    createEdge,
    connectDocument: customConnectDocument,
  });

  const appendTemplateNode = React.useCallback(
    (template?: GraphWorkbenchPaletteItem<TNodeData>, sourceNodeId?: string) => {
      if (readOnly) {
        return;
      }

      const { document, selection } = readLatest();
      const selectedNodeId = selection.nodeIds.at(-1);
      const sourceNode =
        document.nodes.find((node) => node.id === sourceNodeId) ??
        document.nodes.find((node) => node.id === selectedNodeId) ??
        null;
      if (!sourceNode || !sourceNode.outputs?.length) {
        return;
      }

      const templates = template ? [template] : filteredItems;
      for (const candidateTemplate of templates) {
        if (!candidateTemplate.inputs?.length) {
          continue;
        }

        const id = createGraphWorkbenchNodeId(candidateTemplate.id, document);
        const sourceSize = getGraphEditorNodeSize(sourceNode);
        const nextNode = {
          ...candidateTemplate,
          id,
          x: sourceNode.x + sourceSize.width + 120,
          y: sourceNode.y,
        } as GraphEditorNode<TNodeData, TPortType>;
        const documentWithNode = normalizeGraphWorkbenchDocument(
          {
            ...document,
            nodes: [...document.nodes, nextNode],
          },
          normalizeDocument,
        );
        const connection = getFirstValidGraphWorkbenchConnection(
          documentWithNode,
          sourceNode.id,
          nextNode.id,
          getConnectionValidity,
        );

        if (!connection) {
          continue;
        }

        const result = connectDocument(documentWithNode, connection);
        if (!result.connected) {
          continue;
        }

        commitDocument(result.document, {
          selectionAfter: { nodeIds: [id], edgeIds: [], primary: { type: "node", id } },
        });
        return;
      }
    },
    [
      commitDocument,
      connectDocument,
      filteredItems,
      getConnectionValidity,
      normalizeDocument,
      readLatest,
      readOnly,
    ],
  );

  const duplicateSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    if (readOnly || selection.nodeIds.length === 0) {
      return;
    }

    if (customDuplicateSelection) {
      const result = customDuplicateSelection(document, selection);
      commitDocument(result.document, {
        selectionAfter: selectionFromPasteResult(result),
      });
      return;
    }

    dispatch(createGraphEditorDuplicateSelectionOperation(selection));
  }, [commitDocument, customDuplicateSelection, dispatch, readLatest, readOnly]);

  const deleteSelection = React.useCallback(() => {
    if (readOnly) {
      return;
    }
    const { document, selection } = readLatest();
    if (removeSelection) {
      commitDocument(removeSelection(document, selection), { selectionAfter: emptySelection });
      return;
    }

    dispatch(createGraphEditorRemoveSelectionOperation(selection));
  }, [commitDocument, dispatch, readLatest, readOnly, removeSelection]);

  return { addTemplateNode, appendTemplateNode, deleteSelection, duplicateSelection };
}
