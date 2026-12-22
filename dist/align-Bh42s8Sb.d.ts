import { p as GraphEditorEdge, y as GraphEditorSelectionState, c as GraphEditorConnectionInput, e as GraphEditorConnectionValidationOptions, h as GraphEditorDocument, f as GraphEditorConnectionValidity, s as GraphEditorNode, t as GraphEditorNodeTemplate, n as GraphEditorDocumentValidationOptions } from './types-BUH3ynID.js';
import { b as GraphEditorNodeLayoutOptions } from './node-metrics-CKAC_WBK.js';
import { a as GraphEditorAlignMode, b as GraphEditorAlignOptions } from './spatial-Cotv9V_1.js';
import { EditorOperation } from '@moenarch/editor-core/operations';
import { b as GraphEditorWireTieChange, G as GraphEditorAnnotationChange } from './wire-ties-CpKugI5J.js';
import { GraphEditorLayoutResult } from './layout.js';
import { GraphEditorDocumentPatch } from './patches.js';

type GraphEditorOperationId = "graph.select" | "graph.add-node" | "graph.update-node" | "graph.move-nodes" | "graph.remove-selection" | "graph.add-edge" | "graph.update-edge" | "graph.remove-edge" | "graph.duplicate-selection" | "graph.paste" | "graph.create-group" | "graph.ungroup" | "graph.collapse-groups" | "graph.layout" | "graph.align" | "graph.update-viewport" | "graph.replace-document" | "graph.patch" | "graph.wire-tie" | "graph.annotation";
type GraphEditorOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = Omit<EditorOperation<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState>, "apply"> & {
    id: GraphEditorOperationId;
    /**
     * Returns the next document. The runtime passes its `validationOptions`, so an operation accepts
     * the cycles, self edges or undeclared ports the host permits; without them every rule applies.
     */
    apply: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, validationOptions?: GraphEditorDocumentValidationOptions) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    getSelectionAfter?: (before: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, after: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => GraphEditorSelectionState | null | undefined;
    metadata?: Record<string, unknown> & {
        graphEditor?: {
            history?: boolean;
            layoutResult?: GraphEditorLayoutResult<TNodeData, TEdgeData, TPortType>;
            patch?: GraphEditorDocumentPatch;
            wireTieChange?: GraphEditorWireTieChange;
            annotationChange?: GraphEditorAnnotationChange;
            collapseGroups?: {
                groupIds: string[];
                collapsed: boolean;
            };
            align?: GraphEditorAlignOperationPayload;
        };
    };
};
type CreateGraphEditorAddNodeOperationOptions<TNodeData = Record<string, unknown>, TPortType = unknown> = {
    node: GraphEditorNode<TNodeData, TPortType>;
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
} | {
    template: GraphEditorNodeTemplate<TNodeData, TPortType>;
    id: string;
    position: {
        x: number;
        y: number;
    };
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
};
type CreateGraphEditorAddEdgeOperationOptions<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    edge: GraphEditorEdge<TEdgeData>;
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
} | {
    connection: GraphEditorConnectionInput;
    validationOptions?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>;
    createEdge?: (connection: GraphEditorConnectionInput, context: {
        document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
        validity: GraphEditorConnectionValidity;
    }) => GraphEditorEdge<TEdgeData>;
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
};

/**
 * The replayable part of an align or distribute step (#217): what an operation log stores. Node
 * geometry functions (`nodeBodyHeight`, `nodeWidth`) cannot be serialized, so a log replays with
 * `showPortColumnHeaders` only; hosts with composed node bodies replay to the same result only
 * when their bodies do not change node heights or widths.
 */
type GraphEditorAlignOperationPayload = {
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
declare function createGraphEditorAlignOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(mode: GraphEditorAlignMode, options?: GraphEditorAlignOptions & {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

export { type CreateGraphEditorAddEdgeOperationOptions as C, type GraphEditorAlignOperationPayload as G, type CreateGraphEditorAddNodeOperationOptions as a, type GraphEditorOperation as b, type GraphEditorOperationId as c, createGraphEditorAlignOperation as d };
