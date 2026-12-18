import { n as GraphEditorEdge, q as GraphEditorNode, s as GraphEditorPort, G as GraphEditorDocument, a as GraphEditorBounds, p as GraphEditorGroupBounds, w as GraphEditorSelectionState, e as GraphEditorConnectionValidity, c as GraphEditorConnectionInvalidReason, b as GraphEditorConnectionInput, d as GraphEditorConnectionValidationOptions, g as GraphEditorDocumentContext, k as GraphEditorDocumentNormalizationOptions, f as GraphEditorCreateGroupOptions, m as GraphEditorDuplicateNodeOptions, o as GraphEditorGroup, v as GraphEditorSelectionMode, t as GraphEditorSelectableBounds, u as GraphEditorSelectionItem, l as GraphEditorDocumentValidationOptions, h as GraphEditorDocumentDiagnostic } from './types-sxdIii8k.js';
export { i as GraphEditorDocumentDiagnosticCode, j as GraphEditorDocumentNormalizationMode, r as GraphEditorNodeTemplate, x as GraphEditorViewport, y as GraphEditorWireTie } from './types-sxdIii8k.js';
import { G as GraphEditorClipboardPayload, b as GraphEditorPasteResult, a as GraphEditorPasteOptions } from './clipboard-types-DROXa3OB.js';
export { g as graphEditorClipboardFormat, a as graphEditorClipboardVersion, b as graphEditorDocumentFormat, c as graphEditorSchemaVersion } from './constants-_NXtRtPP.js';
import { n as GraphEditorSpatialIndex } from './spatial-index-C_bndWi1.js';
export { G as GraphEditorDependencyAdjacency, a as GraphEditorDependencyDirection, b as GraphEditorDependencyEdge, c as GraphEditorDependencyEdgeRole, d as GraphEditorDependencyTrace, e as GraphEditorDependencyTraceRole, f as GraphEditorNodeSearch, g as GraphEditorNodeSearchField, h as GraphEditorNodeSearchOptions, i as GraphEditorNodeSearchResult, j as GraphEditorNodeSearchResults, k as GraphEditorNodeSearchText, l as GraphEditorSearchableGroup, m as GraphEditorSearchableNode, o as GraphEditorSpatialIndexOptions, p as GraphEditorSpatialIndexStats, q as GraphEditorSpatialQueryOptions, r as createGraphEditorNodeSearch, s as createGraphEditorSpatialIndex, t as describeGraphEditorDependencyTrace, u as graphEditorNodeSearchDefaultLimit, v as normalizeGraphEditorSearchText, w as traceGraphEditorDependencies } from './spatial-index-C_bndWi1.js';
export { G as GraphEditorDocumentValidationError, a as assertGraphEditorDocument, g as graphEditorDocumentAdapter, r as readGraphEditorDocument } from './document-io-BbfCENSI.js';
import { G as GraphEditorWireTieChange } from './wire-ties-BlIQpHIX.js';
export { a as applyGraphEditorWireTieChange, c as createGraphEditorWireTieId, f as followGraphEditorWireTiesToNodes, g as getGraphEditorWireTieByEdgeId, n as normalizeGraphEditorWireTies, p as planGraphEditorWireTieForEdges } from './wire-ties-BlIQpHIX.js';
import { EditorSelection } from '@moenarch/editor-core/selection';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import '@moenarch/editor-core/serialization';

type GraphEditorFoundationNode<TNodeData = Record<string, unknown>, TPortType = unknown> = GraphEditorNode<TNodeData, TPortType> & {
    type: string;
};
type GraphEditorFoundationEdge<TEdgeData = Record<string, unknown>> = GraphEditorEdge<TEdgeData> & {
    sourceId: string;
    targetId: string;
    properties: GraphEditorEdge<TEdgeData>;
};
type GraphEditorFoundationPort<TPortType = unknown, TPortData = Record<string, unknown>> = GraphEditorPort<TPortType, TPortData> & {
    direction: "input" | "output";
};
type GraphEditorGraphAdapter<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    getNodes: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => readonly GraphEditorFoundationNode<TNodeData, TPortType>[];
    getEdges: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => readonly GraphEditorFoundationEdge<TEdgeData>[];
    getPorts: (node: GraphEditorFoundationNode<TNodeData, TPortType>) => readonly GraphEditorFoundationPort<TPortType>[];
};
declare function createGraphEditorGraphAdapter<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(): GraphEditorGraphAdapter<TNodeData, TEdgeData, TPortType>;
declare function toEditorGraphNode<TNodeData, TPortType>(node: GraphEditorNode<TNodeData, TPortType>): GraphEditorFoundationNode<TNodeData, TPortType>;
declare function toEditorGraphEdge<TEdgeData>(edge: GraphEditorEdge<TEdgeData>): GraphEditorFoundationEdge<TEdgeData>;
declare function toEditorGraphPort<TPortType, TPortData>(port: GraphEditorPort<TPortType, TPortData>, direction: GraphEditorFoundationPort<TPortType, TPortData>["direction"]): GraphEditorFoundationPort<TPortType, TPortData>;

declare function getGraphEditorGroupBounds<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, getNodeBounds: (node: GraphEditorNode<TNodeData, TPortType>) => GraphEditorBounds, options?: {
    padding?: number;
    hiddenNodeIds?: readonly string[];
}): GraphEditorGroupBounds[];
declare function graphEditorBoundsContainPoint(bounds: GraphEditorBounds, point: {
    x: number;
    y: number;
}): boolean;
declare function graphEditorBoundsIntersect(left: GraphEditorBounds, right: GraphEditorBounds): boolean;
declare function normalizeGraphEditorBounds(bounds: GraphEditorBounds): GraphEditorBounds;

declare function copyGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState, options?: {
    sourceDocumentId?: string;
    copiedAt?: string;
}): GraphEditorClipboardPayload<TNodeData, TEdgeData, TPortType>;
declare function pasteGraphEditorClipboardPayload<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, payload: GraphEditorClipboardPayload<TNodeData, TEdgeData, TPortType>, options?: GraphEditorPasteOptions): GraphEditorPasteResult<TNodeData, TEdgeData, TPortType>;
declare function duplicateGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState, options?: {
    offsetX?: number;
    offsetY?: number;
}): GraphEditorPasteResult<TNodeData, TEdgeData, TPortType>;

/**
 * Default, domain-neutral explanation for each built-in connection rejection reason. Each phrase
 * completes "Cannot connect A to B: …", so hosts can localize by passing their own table.
 */
declare const graphEditorConnectionRejectionReasonText: Readonly<Record<GraphEditorConnectionInvalidReason, string>>;
/** Explanation used when a rejection carries neither a host message nor a known reason. */
declare const graphEditorConnectionRejectionFallbackText = "the connection is not allowed";
/**
 * Explains why a connection was rejected, without re-validating it.
 *
 * The validity comes from the authoritative checker (`validateGraphEditorConnection` or a host's
 * own). A host-supplied `message` wins and is returned verbatim (trimmed, without a trailing
 * period), so domain-specific details pass through without Graph Editor interpreting them.
 * Otherwise the built-in `reason` maps to `reasonText`. Returns `null` for a valid connection.
 */
declare function describeGraphEditorConnectionRejection(validity: GraphEditorConnectionValidity, reasonText?: Partial<Record<GraphEditorConnectionInvalidReason, string>>): string | null;

declare function createGraphEditorDocumentContext<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): GraphEditorDocumentContext<TNodeData, TEdgeData, TPortType>;
declare function validateGraphEditorConnection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, options?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>): GraphEditorConnectionValidity;
declare function connectGraphEditorNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, options?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

declare function normalizeGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: GraphEditorDocumentNormalizationOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

type GraphEditorIndexedNode<TData = Record<string, unknown>, TPortType = unknown> = {
    id: string;
    index: number;
    label: string;
    properties: GraphEditorNode<TData, TPortType>;
};
type GraphEditorIndexedEdge<TData = Record<string, unknown>> = {
    directed: true;
    id: string;
    index: number;
    source: string;
    target: string;
    properties: GraphEditorEdge<TData>;
};
type GraphEditorSubgraph<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    nodes: Array<GraphEditorIndexedNode<TNodeData, TPortType>>;
    edges: Array<GraphEditorIndexedEdge<TEdgeData>>;
    summary: {
        edgeCount: number;
        offset: number;
        selectedNodeCount: number;
        totalCount: number;
    };
};
type GraphEditorGraphIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    getEdgeById(edgeId: string): GraphEditorIndexedEdge<TEdgeData> | null;
    getNodeById(nodeId: string): GraphEditorIndexedNode<TNodeData, TPortType> | null;
    getSubgraph(query: {
        offset?: number;
        limit?: number;
    }): GraphEditorSubgraph<TNodeData, TEdgeData, TPortType>;
};
declare function createGraphEditorGraphIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): {
    getEdgeById(edgeId: string): GraphEditorIndexedEdge<TEdgeData> | null;
    getNodeById(nodeId: string): GraphEditorIndexedNode<TNodeData, TPortType> | null;
    getSubgraph(query: {
        offset?: number;
        limit?: number;
    }): {
        edges: GraphEditorIndexedEdge<TEdgeData>[];
        nodes: GraphEditorIndexedNode<TNodeData, TPortType>[];
        summary: {
            edgeCount: number;
            offset: number;
            selectedNodeCount: number;
            totalCount: number;
        };
    };
};
declare function detectGraphEditorCycles<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): string[][];
declare function wouldCreateGraphEditorCycle<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, context?: GraphEditorDocumentContext<TNodeData, TEdgeData, TPortType>): boolean;
declare function isGraphEditorDirectedAcyclicGraph<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): boolean;
declare function topologicallySortGraphEditorNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): GraphEditorNode<TNodeData, TPortType>[];

declare function addGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, node: GraphEditorNode<TNodeData, TPortType>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function updateGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string, patch: Partial<GraphEditorNode<TNodeData, TPortType>>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function removeGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function moveGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string, position: {
    x: number;
    y: number;
}): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function addGraphEditorEdge<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, edge: GraphEditorEdge<TEdgeData>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function updateGraphEditorEdge<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, edgeId: string, patch: Partial<GraphEditorEdge<TEdgeData>>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function removeGraphEditorEdge<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, edgeId: string): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
/** Applies one wire-tie change (create, extend, move, remove, untie) to a document. */
declare function changeGraphEditorWireTies<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, change: GraphEditorWireTieChange): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function duplicateGraphEditorNode<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeId: string, options?: GraphEditorDuplicateNodeOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function createGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options: GraphEditorCreateGroupOptions): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function updateGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, groupId: string, patch: Partial<GraphEditorGroup>): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function moveGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, groupId: string, delta: {
    x: number;
    y: number;
}): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function ungroupGraphEditorGroup<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, groupId: string): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
declare function removeGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState): GraphEditorDocument<TNodeData, TEdgeData, TPortType>;

/**
 * Bounded interaction queries over a retained `GraphEditorSpatialIndex`.
 *
 * Each helper only visits index candidates near the query instead of scanning the document, and
 * returns the same result as the equivalent whole-document scan. Work is observable through the
 * index's deterministic `getStats().candidateVisits` counter.
 */
type GraphEditorSpatialDirection = "up" | "right" | "down" | "left";
type GraphEditorNodeIdFilter = ReadonlySet<string> | readonly string[];
/** Node ids within `distance` graph units of `bounds` on both axes, in document order. */
declare function queryGraphEditorNodesNearBounds(index: Pick<GraphEditorSpatialIndex, "query">, bounds: GraphEditorBounds, options?: {
    distance?: number;
    excludeNodeIds?: GraphEditorNodeIdFilter;
}): string[];
type GraphEditorDirectionalQueryOptions = {
    /** Indexed nodes that are never returned, e.g. hidden nodes. */
    excludeNodeIds?: GraphEditorNodeIdFilter;
};
/**
 * Finds the node a directional keyboard move lands on, using node centers from `index`.
 *
 * Candidates lie strictly ahead of the origin center in `direction`. The winner has the smallest
 * perpendicular center offset, then the smallest distance along `direction`, then the
 * lexicographically first id (`localeCompare`). Instead of scanning every node, the search sweeps
 * a band around the origin's axis in doubling chunks, widening the band only while nothing is
 * found and narrowing it to the best perpendicular offset once something is. Returns `null` when
 * the origin is not indexed or no node lies ahead.
 */
declare function findGraphEditorNodeInDirection(index: Pick<GraphEditorSpatialIndex, "query" | "getNodeBounds" | "getIndexedBounds">, fromNodeId: string, direction: GraphEditorSpatialDirection, options?: GraphEditorDirectionalQueryOptions): string | null;

declare function normalizeGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState): GraphEditorSelectionState;
declare function clearGraphEditorSelection(): GraphEditorSelectionState;
declare function replaceGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, item: GraphEditorSelectionItem | null): GraphEditorSelectionState;
declare function updateGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState, item: GraphEditorSelectionItem, mode?: GraphEditorSelectionMode): GraphEditorSelectionState;
declare function getGraphEditorSelectionFromBounds<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, bounds: GraphEditorBounds, items: readonly GraphEditorSelectableBounds[], options?: {
    mode?: GraphEditorSelectionMode;
    selection?: GraphEditorSelectionState;
}): GraphEditorSelectionState;
type GraphEditorSpatialSelectionOptions = {
    mode?: GraphEditorSelectionMode;
    selection?: GraphEditorSelectionState;
    /** Indexed nodes that are not selectable, e.g. hidden nodes. */
    excludeNodeIds?: GraphEditorNodeIdFilter;
    /** Additional non-node selectables (edges, group frames) tested against `bounds` directly. */
    items?: readonly GraphEditorSelectableBounds[];
};
/**
 * Marquee selection backed by the spatial index: nodes are queried from `index`, while
 * `items` (edges, groups) are tested directly. The result equals
 * `getGraphEditorSelectionFromBounds` over every node's bounds followed by `items`.
 */
declare function getGraphEditorSelectionFromSpatialIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, bounds: GraphEditorBounds, index: Pick<GraphEditorSpatialIndex, "query">, options?: GraphEditorSpatialSelectionOptions): GraphEditorSelectionState;
declare function graphEditorSelectionToEditorSelection(selection: GraphEditorSelectionState | null | undefined): EditorSelection;
declare function editorSelectionToGraphEditorSelection<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: EditorSelection | null | undefined): GraphEditorSelectionState;

declare function validateGraphEditorDocument(value: unknown, options?: GraphEditorDocumentValidationOptions): GraphEditorDocumentDiagnostic[];

export { GraphEditorBounds, GraphEditorClipboardPayload, GraphEditorConnectionInput, GraphEditorConnectionInvalidReason, GraphEditorConnectionValidationOptions, GraphEditorConnectionValidity, GraphEditorCreateGroupOptions, type GraphEditorDirectionalQueryOptions, GraphEditorDocument, GraphEditorDocumentContext, GraphEditorDocumentDiagnostic, GraphEditorDocumentNormalizationOptions, GraphEditorDocumentValidationOptions, GraphEditorDuplicateNodeOptions, GraphEditorEdge, type GraphEditorFoundationEdge, type GraphEditorFoundationNode, type GraphEditorFoundationPort, type GraphEditorGraphAdapter, type GraphEditorGraphIndex, GraphEditorGroup, GraphEditorGroupBounds, type GraphEditorIndexedEdge, type GraphEditorIndexedNode, GraphEditorNode, type GraphEditorNodeIdFilter, GraphEditorPasteOptions, GraphEditorPasteResult, GraphEditorPort, GraphEditorSelectableBounds, GraphEditorSelectionItem, GraphEditorSelectionMode, GraphEditorSelectionState, type GraphEditorSpatialDirection, GraphEditorSpatialIndex, type GraphEditorSpatialSelectionOptions, type GraphEditorSubgraph, GraphEditorWireTieChange, addGraphEditorEdge, addGraphEditorNode, changeGraphEditorWireTies, clearGraphEditorSelection, connectGraphEditorNodes, copyGraphEditorSelection, createGraphEditorDocumentContext, createGraphEditorGraphAdapter, createGraphEditorGraphIndex, createGraphEditorGroup, describeGraphEditorConnectionRejection, detectGraphEditorCycles, duplicateGraphEditorNode, duplicateGraphEditorSelection, editorSelectionToGraphEditorSelection, findGraphEditorNodeInDirection, getGraphEditorGroupBounds, getGraphEditorSelectionFromBounds, getGraphEditorSelectionFromSpatialIndex, graphEditorBoundsContainPoint, graphEditorBoundsIntersect, graphEditorConnectionRejectionFallbackText, graphEditorConnectionRejectionReasonText, graphEditorSelectionToEditorSelection, isGraphEditorDirectedAcyclicGraph, moveGraphEditorGroup, moveGraphEditorNode, normalizeGraphEditorBounds, normalizeGraphEditorDocument, normalizeGraphEditorSelection, pasteGraphEditorClipboardPayload, queryGraphEditorNodesNearBounds, removeGraphEditorEdge, removeGraphEditorNode, removeGraphEditorSelection, replaceGraphEditorSelection, toEditorGraphEdge, toEditorGraphNode, toEditorGraphPort, topologicallySortGraphEditorNodes, ungroupGraphEditorGroup, updateGraphEditorEdge, updateGraphEditorGroup, updateGraphEditorNode, updateGraphEditorSelection, validateGraphEditorConnection, validateGraphEditorDocument, wouldCreateGraphEditorCycle };
