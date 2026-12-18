import { setGraphEditorGroupsCollapsed, type GraphEditorSelectionState } from "../core";
import type { GraphEditorOperation } from "./types";

/**
 * Collapses (`collapsed: true`) or expands groups as one undoable step (#162). Collapse state is
 * presentation metadata (`group.minimized`): nodes, Edges, ports and wire ties are identical
 * before and after, so compiled or executed meaning never changes.
 */
export function createGraphEditorCollapseGroupsOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  groupIds: readonly string[],
  collapsed: boolean,
  options: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
  } = {},
): GraphEditorOperation<TNodeData, TEdgeData, TPortType> {
  const plural = groupIds.length === 1 ? "group" : "groups";
  return {
    id: "graph.collapse-groups",
    label: `${collapsed ? "Collapse" : "Expand"} ${plural}`,
    apply: (document) => setGraphEditorGroupsCollapsed(document, groupIds, collapsed),
    metadata: { graphEditor: { collapseGroups: { groupIds: [...groupIds], collapsed } } },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter,
  };
}
