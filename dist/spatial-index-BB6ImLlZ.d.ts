import { G as GraphEditorDocument, a as GraphEditorBounds, q as GraphEditorNode } from './types-sxdIii8k.js';

type GraphEditorSpatialIndexOptions<TNodeData = Record<string, unknown>, TPortType = unknown> = {
    /** Authoritative graph-space bounds for a node. Nodes with non-finite bounds are not indexed. */
    getNodeBounds: (node: GraphEditorNode<TNodeData, TPortType>) => GraphEditorBounds;
    /** Grid cell edge length in graph units. Defaults to 512. */
    cellSize?: number;
    /** Node ids excluded from the index, e.g. hidden nodes. */
    hiddenNodeIds?: readonly string[];
};
type GraphEditorSpatialQueryOptions = {
    /** Graph-space margin added on every side of the query bounds. Defaults to 0. */
    overscan?: number;
};
/** Deterministic work counters; they never depend on timing. */
type GraphEditorSpatialIndexStats = {
    indexedNodes: number;
    rebuilds: number;
    updates: number;
    queries: number;
    /** Indexed nodes whose bounds were tested against a query. */
    candidateVisits: number;
};
/**
 * A retained graph-space index over node bounds.
 *
 * The index owns a snapshot of node bounds taken from `source`. It never observes documents:
 * callers invalidate it explicitly with `updateNodes` when only node geometry changed, or
 * `rebuild` when nodes were added, removed, reordered, or hidden. Query results are node ids in
 * source document order, so equivalent documents and queries yield identical results.
 */
type GraphEditorSpatialIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    readonly source: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    query(bounds: GraphEditorBounds, options?: GraphEditorSpatialQueryOptions): string[];
    getNodeBounds(nodeId: string): GraphEditorBounds | undefined;
    /**
     * The smallest bounds containing every indexed node, or `undefined` when nothing is indexed.
     * Maintained incrementally; recomputed only after a node on the outer edge moved inward.
     */
    getIndexedBounds(): GraphEditorBounds | undefined;
    rebuild(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>): void;
    /**
     * Re-reads bounds for `nodeIds` from `document`. Falls back to a full rebuild when the node
     * set or order differs from the indexed source.
     */
    updateNodes(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeIds: readonly string[]): void;
    getStats(): GraphEditorSpatialIndexStats;
    resetStats(): void;
};
declare function createGraphEditorSpatialIndex<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options: GraphEditorSpatialIndexOptions<TNodeData, TPortType>): GraphEditorSpatialIndex<TNodeData, TEdgeData, TPortType>;

export { type GraphEditorSpatialIndex as G, type GraphEditorSpatialIndexOptions as a, type GraphEditorSpatialIndexStats as b, type GraphEditorSpatialQueryOptions as c, createGraphEditorSpatialIndex as d };
