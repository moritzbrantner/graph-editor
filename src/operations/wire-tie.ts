import {
  changeGraphEditorWireTies,
  type GraphEditorSelectionState,
  type GraphEditorWireTieChange,
} from "../core";
import type { GraphEditorOperation } from "./types";

const graphEditorWireTieOperationLabels: Record<GraphEditorWireTieChange["type"], string> = {
  create: "Tie connections",
  extend: "Add connections to wire tie",
  move: "Move wire tie",
  remove: "Remove wire tie",
  untie: "Untie connections",
};

/**
 * One undoable wire-tie edit (#83). Ties are layout metadata: the operation never adds, removes
 * or rewires an Edge, so semantic connectivity is identical before and after.
 */
export function createGraphEditorWireTieOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  change: GraphEditorWireTieChange,
  options: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
  } = {},
): GraphEditorOperation<TNodeData, TEdgeData, TPortType> {
  return {
    id: "graph.wire-tie",
    label: graphEditorWireTieOperationLabels[change.type],
    apply: (document, validationOptions) =>
      changeGraphEditorWireTies(document, change, validationOptions),
    metadata: { graphEditor: { wireTieChange: change } },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter,
  };
}
