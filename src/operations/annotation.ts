import {
  changeGraphEditorAnnotations,
  type GraphEditorAnnotationChange,
  type GraphEditorSelectionState,
} from "../core";
import type { GraphEditorOperation } from "./types";

function getGraphEditorAnnotationOperationLabel(change: GraphEditorAnnotationChange) {
  switch (change.type) {
    case "create":
      return "Add note";
    case "edit":
      return "Edit note";
    case "move":
      return "Move note";
    case "resize":
      return "Resize note";
    case "attach":
      return change.target ? "Attach note" : "Detach note";
    case "remove":
      return change.annotationIds.length === 1 ? "Delete note" : "Delete notes";
  }
}

/**
 * One undoable note edit (#218). Notes are presentation metadata: the operation never adds,
 * removes or changes a node, port or Edge, so the graph a host compiles is identical before and
 * after.
 */
export function createGraphEditorAnnotationOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  change: GraphEditorAnnotationChange,
  options: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
  } = {},
): GraphEditorOperation<TNodeData, TEdgeData, TPortType> {
  return {
    id: "graph.annotation",
    label: getGraphEditorAnnotationOperationLabel(change),
    apply: (document, validationOptions) =>
      changeGraphEditorAnnotations(document, change, validationOptions),
    metadata: { graphEditor: { annotationChange: change } },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter,
  };
}
