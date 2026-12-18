import { q as GraphEditorNode, s as GraphEditorPort, G as GraphEditorDocument } from './types-sxdIii8k.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';

type GraphEditorNodeSize = {
    width: number;
    height: number;
};
type GraphEditorNodeLayoutOptions = {
    showPortColumnHeaders?: boolean;
    /**
     * Height in pixels of consumer-composed body content between a node's header and its ports
     * (see `GraphCanvas` `renderNodeBody`). Called with the full node; minimized and compact nodes
     * have no body. Keeps every geometry consumer (ports, edges, snapping, bounds) on one model.
     */
    nodeBodyHeight?: (node: GraphEditorNodeBodyMetricsInput) => number;
    /**
     * Width in pixels for a node, for example to fit a long label or an inline editor. Applies to
     * every presentation. Return `undefined` (or a non-positive value) for the default width of the
     * node's presentation.
     */
    nodeWidth?: (node: GraphEditorNodeBodyMetricsInput) => number | undefined;
    /**
     * @deprecated Since #48 a minimized node is always one line with its port anchors on the left
     * and right edges (the former `inline` layout). The option is accepted and ignored.
     */
    minimizedLayout?: GraphEditorNodeMinimizedLayout;
};
/** @deprecated Minimized nodes have one layout since #48; see `minimizedLayout`. */
type GraphEditorNodeMinimizedLayout = "stacked" | "inline";
/**
 * How a node is presented, which decides its geometry (#48):
 *
 * - `default`: header, optional composed body and one row per port.
 * - `compact`: an intrinsically small node (`variant: "compact"`). It is one fixed-size line with
 *   its label and a one-line port summary, and no description, body, category chip, menu or
 *   minimize control. Every port is an edge anchor; each side spreads its anchors evenly over the
 *   node height. A compact node is already minimal, so `minimized` has no effect on it.
 * - `minimized`: a temporary collapsed representation of a normal node (`minimized: true`). It is
 *   one stable line: header label, optional minimized content and controls, with every port as an
 *   edge anchor spread evenly per side, exactly like a compact node. Restoring returns the node to
 *   its `default` geometry; no full-body geometry is kept or assumed while minimized.
 */
type GraphEditorNodePresentation = "default" | "compact" | "minimized";
/** Width of a compact node. */
declare const graphEditorNodeCompactWidth = 240;
/** Height of a compact node: one line. */
declare const graphEditorNodeCompactHeight = 48;
/** Default width of a minimized node (`nodeWidth` may override it). */
declare const graphEditorNodeMinimizedWidth = 230;
/** Height of a minimized node: one line. */
declare const graphEditorNodeMinimizedHeight = 36;
/** One port's anchor: where its connection dot is centred, relative to the node's top-left. */
type GraphEditorNodePortAnchor = {
    portId: string;
    direction: "input" | "output";
    /** Index of the port within its side. */
    index: number;
    x: number;
    y: number;
};
/**
 * The deterministic geometry of one node. Rendering, port anchors, edges, snapping, hit testing,
 * selection bounds and the minimap all derive from it (through `getGraphEditorNodeSize` and
 * `getGraphEditorNodePortCenterOffset`, which return the same numbers).
 */
type GraphEditorNodeGeometry = {
    presentation: GraphEditorNodePresentation;
    width: number;
    height: number;
    /** Height of the header band. Equals `height` for the one-line presentations. */
    headerHeight: number;
    /** Height of composed body content; 0 unless `default` with a body. */
    bodyHeight: number;
    inputs: GraphEditorNodePortAnchor[];
    outputs: GraphEditorNodePortAnchor[];
};
type GraphEditorNodeBodyMetricsInput = GraphEditorNodeMetricsInput & {
    id?: string;
    kind?: string;
    data?: unknown;
};
type GraphEditorNodeMetricsInput<TNodeData = Record<string, unknown>> = Pick<GraphEditorNode<TNodeData>, "description" | "minimized" | "packageLabel" | "variant"> & {
    inputs?: readonly GraphEditorPort[];
    outputs?: readonly GraphEditorPort[];
};
/**
 * Height in pixels of one expanded port row (#47). The rendered row and every geometry consumer
 * (port centers, node height, edges, snapping, bounds) read this one value, so they agree.
 */
declare const graphEditorNodePortRowHeight = 30;
/** Vertical gap in pixels between two expanded port rows. */
declare const graphEditorNodePortRowGap = 2;
/** The presentation that decides a node's geometry; see `GraphEditorNodePresentation`. */
declare function getGraphEditorNodePresentation(node: Pick<GraphEditorNodeMetricsInput, "minimized" | "variant">): GraphEditorNodePresentation;
declare function getGraphEditorNodeSize<TNodeData = Record<string, unknown>>(node: GraphEditorNodeMetricsInput<TNodeData>, options?: GraphEditorNodeLayoutOptions): GraphEditorNodeSize;
/**
 * Vertical offset of a port's anchor from the node's top. Minimized ports share one midpoint per side.
 * Compact nodes spread each side's anchors evenly over the node height, so pass the port's
 * `direction`; without it both sides are spread over the larger port count.
 */
declare function getGraphEditorNodePortCenterOffset<TNodeData = Record<string, unknown>>(node: GraphEditorNodeMetricsInput<TNodeData>, portIndex: number, options?: GraphEditorNodeLayoutOptions, direction?: "input" | "output"): number;
/**
 * The full deterministic geometry of a node: presentation, size, header and body heights, and an
 * anchor for every port. Inputs anchor on the left edge (`x: 0`), outputs on the right edge
 * (`x: width`). Equal inputs always give equal geometry, and every port keeps an anchor in every
 * presentation, so minimizing or restoring a node never loses a connection.
 */
declare function getGraphEditorNodeGeometry<TNodeData = Record<string, unknown>>(node: GraphEditorNodeMetricsInput<TNodeData>, options?: GraphEditorNodeLayoutOptions): GraphEditorNodeGeometry;
/** Height of composed body content for a `default` node (0 without a body). */
declare function getGraphEditorNodeBodyHeight<TNodeData = Record<string, unknown>>(node: GraphEditorNodeMetricsInput<TNodeData>, options?: GraphEditorNodeLayoutOptions): number;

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

export { type GraphEditorLayoutDiagnostic, type GraphEditorLayoutDiagnosticCode, type GraphEditorLayoutDirection, type GraphEditorLayoutGroupMode, type GraphEditorLayoutOptions, type GraphEditorLayoutResult, type GraphEditorNodeBodyMetricsInput, type GraphEditorNodeGeometry, type GraphEditorNodeLayoutOptions, type GraphEditorNodeMinimizedLayout, type GraphEditorNodePortAnchor, type GraphEditorNodePresentation, type GraphEditorNodeSize, getGraphEditorNodeBodyHeight, getGraphEditorNodeGeometry, getGraphEditorNodePortCenterOffset, getGraphEditorNodePresentation, getGraphEditorNodeSize, graphEditorNodeCompactHeight, graphEditorNodeCompactWidth, graphEditorNodeMinimizedHeight, graphEditorNodeMinimizedWidth, graphEditorNodePortRowGap, graphEditorNodePortRowHeight, layoutGraphEditorDocument };
