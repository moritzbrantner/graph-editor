import { h as GraphEditorDocument, b as GraphEditorBounds, s as GraphEditorNode } from './types-BUH3ynID.js';

/**
 * Upstream and downstream dependency tracing (#161).
 *
 * A trace walks the directed connections of a graph from one or more root nodes and reports which
 * nodes and edges lie on their dependency paths. It reads the document context's incoming and
 * outgoing edge lists (`createGraphEditorDocumentContext`) instead of keeping an index of its own,
 * visits each reached node once (so cycles end) and keeps every traversed edge (so parallel
 * branches between the same nodes all stay on the path). Tracing never edits the document.
 */
/** Which way a trace follows connections: to the sources a node depends on, to its dependents, or both. */
type GraphEditorDependencyDirection = "upstream" | "downstream" | "both";
/** How a node takes part in a trace. `both` marks a node reached in each direction (a cycle). */
type GraphEditorDependencyTraceRole = "root" | "upstream" | "downstream" | "both";
/** How an edge takes part in a trace. */
type GraphEditorDependencyEdgeRole = "upstream" | "downstream" | "both";
/** The connection shape a trace needs. Document edges and canvas edges both satisfy it. */
type GraphEditorDependencyEdge = {
    id: string;
    sourceNodeId: string;
    targetNodeId: string;
};
/**
 * Incoming and outgoing edges per node. A `GraphEditorDocumentContext` satisfies it, so a trace
 * reuses the context a host already built.
 */
type GraphEditorDependencyAdjacency = {
    incomingEdgesByNodeId: ReadonlyMap<string, readonly GraphEditorDependencyEdge[]>;
    outgoingEdgesByNodeId: ReadonlyMap<string, readonly GraphEditorDependencyEdge[]>;
};
type GraphEditorDependencyTrace = {
    direction: GraphEditorDependencyDirection;
    /** The roots the trace started from, deduplicated, in the order given. */
    rootNodeIds: readonly string[];
    /** Every node on a dependency path, roots included, in the order the walk reached them. */
    nodes: ReadonlyMap<string, GraphEditorDependencyTraceRole>;
    /** Every edge on a dependency path, in the order the walk traversed them. */
    edges: ReadonlyMap<string, GraphEditorDependencyEdgeRole>;
    /** Nodes reached upstream of the roots (roots excluded). */
    upstreamNodeCount: number;
    /** Nodes reached downstream of the roots (roots excluded). */
    downstreamNodeCount: number;
    /**
     * Edge-list entries the walk visited. It is bounded by the edges incident to the traced nodes,
     * never by the size of the whole document, so it doubles as a work counter.
     */
    visits: number;
};
/**
 * Traces the dependency paths of `rootNodeIds` through `adjacency`. Unknown roots are kept as
 * roots without paths. The walk is breadth-first and iterative, so long chains never exhaust the
 * call stack, and its output order is deterministic for a given adjacency.
 */
declare function traceGraphEditorDependencies(adjacency: GraphEditorDependencyAdjacency, rootNodeIds: readonly string[], direction: GraphEditorDependencyDirection): GraphEditorDependencyTrace;
/**
 * A short sentence for a trace, for status regions and announcements, such as
 * "Upstream of Merge: 4 nodes, 5 connections". `rootLabel` names the roots (a node label, or a
 * count for several roots).
 */
declare function describeGraphEditorDependencyTrace(trace: Pick<GraphEditorDependencyTrace, "direction" | "nodes" | "edges" | "rootNodeIds">, rootLabel: string): string;

/**
 * Finding existing nodes by label, identity and host-supplied text (#161).
 *
 * Node search finds node instances already in a document, unlike a palette search, which finds
 * templates to create. Entries are built once per node list; each query then tests every entry's
 * normalized text once, ranks the matches deterministically and returns the best ones with the
 * identity and group context a host needs to tell equal labels apart.
 */
/** Text a host supplies for a node's search entry, such as a type name or nested content. */
type GraphEditorNodeSearchText = {
    /** The result's title. Defaults to the node's label. */
    label?: string;
    /** The result's secondary line, such as a type or a path. Defaults to the node's category. */
    detail?: string;
    /**
     * More searchable words that are not shown, such as setting values, or the labels of nodes a
     * collapsed node stands for, so searching a nested node finds its visible container.
     */
    keywords?: readonly string[];
};
/** The node fields node search reads by default. Document and canvas nodes both satisfy it. */
type GraphEditorSearchableNode = {
    id: string;
    label: string;
    kind?: string;
    category?: string;
    categoryPath?: readonly string[];
    tags?: readonly string[];
};
/** The group shape node search reads for group context. */
type GraphEditorSearchableGroup = {
    id: string;
    label: string;
    nodeIds: readonly string[];
};
/** Which text of an entry matched a query, best first. */
type GraphEditorNodeSearchField = "label" | "id" | "detail" | "group" | "keyword";
type GraphEditorNodeSearchResult = {
    /**
     * What the result finds: a node, or a canvas note (#218) when the search was given
     * `annotations`. For a note, `nodeId` is the note's id.
     */
    kind: "node" | "annotation";
    nodeId: string;
    label: string;
    detail?: string;
    groupId?: string;
    groupLabel?: string;
    /** The best field the query matched. */
    field: GraphEditorNodeSearchField;
    /** Lower ranks first: an exact label, a label prefix, word prefixes, then any other match. */
    rank: number;
};
type GraphEditorNodeSearchResults = {
    /** The best matches, at most `limit`, ordered by rank, then label, then node id. */
    results: GraphEditorNodeSearchResult[];
    /** All matches, including those past `limit`. */
    total: number;
    /** Entries tested: every searchable node once. A work counter. */
    candidates: number;
};
type GraphEditorNodeSearchOptions<TNode extends GraphEditorSearchableNode> = {
    groups?: readonly GraphEditorSearchableGroup[];
    /** Host text for a node; returned fields replace or extend the defaults. */
    getNodeSearchText?: (node: TNode) => GraphEditorNodeSearchText | undefined;
    /** Nodes left out of the results, such as hidden nodes. */
    excludeNodeIds?: ReadonlySet<string>;
    /**
     * Canvas notes (#218) to search by their text. A note's first line is its label and the rest
     * of its text is searchable without being shown; a note attached to a node or group names it
     * in the detail line.
     */
    annotations?: readonly GraphEditorSearchableAnnotation[];
};
/** The note shape node search reads (#218). */
type GraphEditorSearchableAnnotation = {
    id: string;
    text: string;
    attachedTo?: {
        type: "node" | "group";
        id: string;
    };
};
type GraphEditorNodeSearch = {
    /** Searchable nodes. */
    size: number;
    search(query: string, options?: {
        limit?: number;
    }): GraphEditorNodeSearchResults;
};
/** The default result limit. */
declare const graphEditorNodeSearchDefaultLimit = 50;
/**
 * Builds a node search over `nodes`. Building is one pass over the nodes and groups; call it again
 * when they change.
 */
declare function createGraphEditorNodeSearch<TNode extends GraphEditorSearchableNode>(nodes: readonly TNode[], options?: GraphEditorNodeSearchOptions<TNode>): GraphEditorNodeSearch;
/**
 * Search text normalization: Unicode NFKC, lower case, and runs of whitespace collapsed, so
 * canonically equal text matches and the comparison never depends on the locale.
 */
declare function normalizeGraphEditorSearchText(value: string): string;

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

export { type GraphEditorDependencyAdjacency as G, type GraphEditorDependencyDirection as a, type GraphEditorDependencyEdge as b, type GraphEditorDependencyEdgeRole as c, type GraphEditorDependencyTrace as d, type GraphEditorDependencyTraceRole as e, type GraphEditorNodeSearch as f, type GraphEditorNodeSearchField as g, type GraphEditorNodeSearchOptions as h, type GraphEditorNodeSearchResult as i, type GraphEditorNodeSearchResults as j, type GraphEditorNodeSearchText as k, type GraphEditorSearchableAnnotation as l, type GraphEditorSearchableGroup as m, type GraphEditorSearchableNode as n, type GraphEditorSpatialIndex as o, type GraphEditorSpatialIndexOptions as p, type GraphEditorSpatialIndexStats as q, type GraphEditorSpatialQueryOptions as r, createGraphEditorNodeSearch as s, createGraphEditorSpatialIndex as t, describeGraphEditorDependencyTrace as u, graphEditorNodeSearchDefaultLimit as v, normalizeGraphEditorSearchText as w, traceGraphEditorDependencies as x };
