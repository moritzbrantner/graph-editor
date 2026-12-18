import { q as GraphEditorNode, f as GraphEditorDocument } from './types-C0ZUjgGW.js';
export { G as GraphEditorNodeBodyMetricsInput, a as GraphEditorNodeGeometry, b as GraphEditorNodeLayoutOptions, c as GraphEditorNodeMinimizedLayout, d as GraphEditorNodePortAnchor, e as GraphEditorNodePresentation, f as GraphEditorNodeSize, g as getGraphEditorNodeBodyHeight, h as getGraphEditorNodeGeometry, i as getGraphEditorNodePortCenterOffset, j as getGraphEditorNodePresentation, k as getGraphEditorNodeSize, l as graphEditorNodeCompactHeight, m as graphEditorNodeCompactWidth, n as graphEditorNodeMinimizedHeight, o as graphEditorNodeMinimizedWidth, p as graphEditorNodePortRowGap, q as graphEditorNodePortRowHeight } from './node-metrics-71XP7dPC.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';

type GraphEditorLayoutDirection = "right" | "down";
/**
 * How graph groups influence layout.
 *
 * - `"cluster"` keeps the members of each group contiguous and treats groups whose members all stay
 *   fixed as obstacles for other arranged nodes. Groups stay flat entities; they are never turned
 *   into nested graph documents.
 * - `"ignore"` lays nodes out as if the document had no groups.
 */
type GraphEditorLayoutGroupMode = "cluster" | "ignore";
type GraphEditorLayoutOptions<TNodeData = Record<string, unknown>> = {
    /** Arrange only these nodes. Every other node keeps its position and acts as a fixed anchor. */
    nodeIds?: readonly string[];
    direction?: GraphEditorLayoutDirection;
    nodeWidth?: number | ((node: GraphEditorNode<TNodeData>) => number);
    nodeHeight?: number | ((node: GraphEditorNode<TNodeData>) => number);
    rankSeparation?: number;
    nodeSeparation?: number;
    edgeSeparation?: number;
    marginX?: number;
    marginY?: number;
    /**
     * Nodes that keep their exact position. Pinned nodes still take part in ranking, so the free
     * nodes are arranged around them; the first pinned node (in document order) anchors the result.
     */
    pinnedNodeIds?: readonly string[];
    /** Defaults to `"cluster"`. */
    groups?: GraphEditorLayoutGroupMode;
    /**
     * Displace arranged nodes along the cross axis so they keep `nodeSeparation` clearance from fixed
     * nodes (pinned nodes and nodes outside `nodeIds`) and from fixed group bounds. Defaults to `true`.
     */
    avoidOverlaps?: boolean;
};

type GraphEditorLayoutDiagnosticCode = 
/** A cycle among arranged nodes: at least one edge is reversed, so rank order cannot follow it. */
"cycle"
/** `nodeIds` or `pinnedNodeIds` referenced a node that does not exist. */
 | "unknown-node"
/** An arranged node was moved along the cross axis to clear a fixed node or fixed group. */
 | "overlap-resolved"
/** A pinned node overlaps another fixed node; layout cannot separate two fixed nodes. */
 | "fixed-overlap"
/** A group is only partly arranged; its other members stay put, so the group may stretch. */
 | "group-partially-arranged"
/** A node belongs to several groups; it is clustered with the first group only. */
 | "group-overlap";
type GraphEditorLayoutDiagnostic = {
    code: GraphEditorLayoutDiagnosticCode;
    severity: "info" | "warning";
    message: string;
    nodeIds: string[];
    groupIds?: string[];
};
type GraphEditorLayoutResult<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    changedNodeIds: string[];
    cycles: string[][];
    diagnostics: GraphEditorLayoutDiagnostic[];
};
/**
 * Lays out a graph document with Dagre while honoring pinned nodes, partial selections and groups.
 *
 * Output is deterministic: the same document and options always yield the same positions, and ties
 * are broken by document order. Without pins, groups or a selection the result is identical to a
 * plain Dagre layout aligned to the previous top-left corner.
 */
declare function layoutGraphEditorDocument<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: GraphEditorLayoutOptions<TNodeData>): GraphEditorLayoutResult<TNodeData, TEdgeData, TPortType>;

export { type GraphEditorLayoutDiagnostic, type GraphEditorLayoutDiagnosticCode, type GraphEditorLayoutDirection, type GraphEditorLayoutGroupMode, type GraphEditorLayoutOptions, type GraphEditorLayoutResult, layoutGraphEditorDocument };
