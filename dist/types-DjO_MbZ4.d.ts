import { EditorOperation } from '@moenarch/editor-core/operations';
import { n as GraphEditorEdge, w as GraphEditorSelectionState, b as GraphEditorConnectionInput, d as GraphEditorConnectionValidationOptions, G as GraphEditorDocument, e as GraphEditorConnectionValidity, q as GraphEditorNode, r as GraphEditorNodeTemplate } from './types-sxdIii8k.js';
import { G as GraphEditorWireTieChange } from './wire-ties-BlIQpHIX.js';
import { GraphEditorLayoutResult } from './layout.js';
import { GraphEditorDocumentPatch } from './patches.js';

type GraphEditorOperationId = "graph.select" | "graph.add-node" | "graph.update-node" | "graph.move-nodes" | "graph.remove-selection" | "graph.add-edge" | "graph.update-edge" | "graph.remove-edge" | "graph.duplicate-selection" | "graph.paste" | "graph.create-group" | "graph.ungroup" | "graph.collapse-groups" | "graph.layout" | "graph.update-viewport" | "graph.replace-document" | "graph.patch" | "graph.wire-tie";
type GraphEditorOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = EditorOperation<GraphEditorDocument<TNodeData, TEdgeData, TPortType>, GraphEditorSelectionState> & {
    id: GraphEditorOperationId;
    getSelectionAfter?: (before: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, after: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => GraphEditorSelectionState | null | undefined;
    metadata?: Record<string, unknown> & {
        graphEditor?: {
            history?: boolean;
            layoutResult?: GraphEditorLayoutResult<TNodeData, TEdgeData, TPortType>;
            patch?: GraphEditorDocumentPatch;
            wireTieChange?: GraphEditorWireTieChange;
            collapseGroups?: {
                groupIds: string[];
                collapsed: boolean;
            };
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

export type { CreateGraphEditorAddEdgeOperationOptions as C, GraphEditorOperation as G, CreateGraphEditorAddNodeOperationOptions as a, GraphEditorOperationId as b };
