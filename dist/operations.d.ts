import { b as GraphEditorOperation, C as CreateGraphEditorAddEdgeOperationOptions, a as CreateGraphEditorAddNodeOperationOptions } from './align-Bh42s8Sb.js';
export { G as GraphEditorAlignOperationPayload, c as GraphEditorOperationId, d as createGraphEditorAlignOperation } from './align-Bh42s8Sb.js';
import { y as GraphEditorSelectionState, h as GraphEditorDocument, z as GraphEditorViewport, p as GraphEditorEdge, s as GraphEditorNode } from './types-BUH3ynID.js';
import { G as GraphEditorAnnotationChange, b as GraphEditorWireTieChange } from './wire-ties-CpKugI5J.js';
import { G as GraphEditorClipboardPayload, a as GraphEditorPasteOptions } from './clipboard-types-DIc0zIvi.js';
import { GraphEditorLayoutOptions } from './layout.js';
import { GraphEditorDocumentPatch } from './patches.js';
import './node-metrics-CKAC_WBK.js';
import './spatial-Cotv9V_1.js';
import '@moenarch/editor-core/operations';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import './constants-_NXtRtPP.js';
import '@moenarch/editor-core/patches';

/**
 * One undoable note edit (#218). Notes are presentation metadata: the operation never adds,
 * removes or changes a node, port or Edge, so the graph a host compiles is identical before and
 * after.
 */
declare function createGraphEditorAnnotationOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(change: GraphEditorAnnotationChange, options?: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

declare function createGraphEditorDuplicateSelectionOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(selection: GraphEditorSelectionState, options?: {
    offsetX?: number;
    offsetY?: number;
    selectionBefore?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorPasteOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(payload: GraphEditorClipboardPayload<TNodeData, TEdgeData, TPortType>, options?: GraphEditorPasteOptions & {
    selectionBefore?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

declare function createGraphEditorCreateGroupOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(nodeIds: readonly string[], options?: {
    id?: string;
    label?: string;
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorUngroupOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(groupIds: readonly string[], options?: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorLayoutOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(options?: GraphEditorLayoutOptions<TNodeData> & {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorUpdateViewportOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(viewport: GraphEditorViewport, options?: {
    history?: boolean;
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorPatchOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(patch: GraphEditorDocumentPatch, options?: {
    label?: string;
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
    strict?: boolean;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorReplaceDocumentOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: {
    label?: string;
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

declare function createGraphEditorAddEdgeOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(options: CreateGraphEditorAddEdgeOperationOptions<TNodeData, TEdgeData, TPortType>): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorUpdateEdgeOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(edgeId: string, patch: Partial<GraphEditorEdge<TEdgeData>>, options?: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorRemoveEdgeOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(edgeId: string, options?: {
    selectionBefore?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

/**
 * Collapses (`collapsed: true`) or expands groups as one undoable step (#162). Collapse state is
 * presentation metadata (`group.minimized`): nodes, Edges, ports and wire ties are identical
 * before and after, so compiled or executed meaning never changes.
 */
declare function createGraphEditorCollapseGroupsOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(groupIds: readonly string[], collapsed: boolean, options?: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

declare function createGraphEditorSelectOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(selection: GraphEditorSelectionState, selectionBefore?: GraphEditorSelectionState): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorAddNodeOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(options: CreateGraphEditorAddNodeOperationOptions<TNodeData, TPortType>): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorUpdateNodeOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(nodeId: string, patch: Partial<GraphEditorNode<TNodeData, TPortType>>, options?: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorMoveNodesOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(positionsByNodeId: Readonly<Record<string, {
    x: number;
    y: number;
}>>, options?: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
    merge?: boolean;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorRemoveSelectionOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(selection: GraphEditorSelectionState, options?: {
    selectionBefore?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

/**
 * One undoable wire-tie edit (#83). Ties are layout metadata: the operation never adds, removes
 * or rewires an Edge, so semantic connectivity is identical before and after.
 */
declare function createGraphEditorWireTieOperation<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(change: GraphEditorWireTieChange, options?: {
    selectionBefore?: GraphEditorSelectionState;
    selectionAfter?: GraphEditorSelectionState;
}): GraphEditorOperation<TNodeData, TEdgeData, TPortType>;

export { CreateGraphEditorAddEdgeOperationOptions, CreateGraphEditorAddNodeOperationOptions, GraphEditorOperation, createGraphEditorAddEdgeOperation, createGraphEditorAddNodeOperation, createGraphEditorAnnotationOperation, createGraphEditorCollapseGroupsOperation, createGraphEditorCreateGroupOperation, createGraphEditorDuplicateSelectionOperation, createGraphEditorLayoutOperation, createGraphEditorMoveNodesOperation, createGraphEditorPasteOperation, createGraphEditorPatchOperation, createGraphEditorRemoveEdgeOperation, createGraphEditorRemoveSelectionOperation, createGraphEditorReplaceDocumentOperation, createGraphEditorSelectOperation, createGraphEditorUngroupOperation, createGraphEditorUpdateEdgeOperation, createGraphEditorUpdateNodeOperation, createGraphEditorUpdateViewportOperation, createGraphEditorWireTieOperation };
