import { followGraphEditorWireTiesToNodes, type GraphEditorSelectionState } from "../core";
import { type GraphEditorNodeLayoutOptions } from "../node-metrics";
import {
  alignGraphEditorItems,
  graphEditorAlignModeLabels,
  type GraphEditorAlignMode,
  type GraphEditorAlignOptions,
} from "../spatial";

import type { GraphEditorOperation } from "./types";

/**
 * The replayable part of an align or distribute step (#217): what an operation log stores. Node
 * geometry functions (`nodeBodyHeight`, `nodeWidth`) cannot be serialized, so a log replays with
 * `showPortColumnHeaders` only; hosts with composed node bodies replay to the same result only
 * when their bodies do not change node heights or widths.
 */
export type GraphEditorAlignOperationPayload = {
  mode: GraphEditorAlignMode;
  nodeIds: string[];
  groupIds?: string[];
  pinnedNodeIds?: string[];
  layoutOptions?: Pick<GraphEditorNodeLayoutOptions, "showPortColumnHeaders">;
};

/**
 * Aligns or distributes nodes and whole groups as one undoable `graph.align` step (#217); see
 * `alignGraphEditorItems`. Only node positions change. Wire ties follow like they follow a drag:
 * a tie moves only when every endpoint of every member moved by the same offset.
 */
export function createGraphEditorAlignOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  mode: GraphEditorAlignMode,
  options: GraphEditorAlignOptions & {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
  } = {},
): GraphEditorOperation<TNodeData, TEdgeData, TPortType> {
  const { selectionBefore, selectionAfter, ...alignOptions } = options;
  const payload: GraphEditorAlignOperationPayload = {
    mode,
    nodeIds: [...(alignOptions.nodeIds ?? [])],
    ...(alignOptions.groupIds?.length ? { groupIds: [...alignOptions.groupIds] } : {}),
    ...(alignOptions.pinnedNodeIds?.length
      ? { pinnedNodeIds: [...alignOptions.pinnedNodeIds] }
      : {}),
    ...(alignOptions.layoutOptions?.showPortColumnHeaders !== undefined
      ? {
          layoutOptions: {
            showPortColumnHeaders: alignOptions.layoutOptions.showPortColumnHeaders,
          },
        }
      : {}),
  };
  return {
    id: "graph.align",
    label: graphEditorAlignModeLabels[mode],
    apply: (document) => {
      const { document: aligned, changedNodeIds } = alignGraphEditorItems(
        document,
        mode,
        alignOptions,
      );
      if (changedNodeIds.length === 0) {
        return document;
      }
      const wireTies = followGraphEditorWireTiesToNodes(
        aligned.wireTies,
        aligned.edges,
        document.nodes,
        aligned.nodes,
        "rigid",
      );
      return wireTies === aligned.wireTies ? aligned : { ...aligned, wireTies };
    },
    metadata: { graphEditor: { align: payload } },
    selectionBefore,
    selectionAfter,
  };
}
