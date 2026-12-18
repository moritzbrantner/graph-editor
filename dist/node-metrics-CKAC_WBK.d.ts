import { s as GraphEditorNode, u as GraphEditorPort } from './types-BUH3ynID.js';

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

export { type GraphEditorNodeBodyMetricsInput as G, type GraphEditorNodeGeometry as a, type GraphEditorNodeLayoutOptions as b, type GraphEditorNodeMinimizedLayout as c, type GraphEditorNodePortAnchor as d, type GraphEditorNodePresentation as e, type GraphEditorNodeSize as f, getGraphEditorNodeBodyHeight as g, getGraphEditorNodeGeometry as h, getGraphEditorNodePortCenterOffset as i, getGraphEditorNodePresentation as j, getGraphEditorNodeSize as k, graphEditorNodeCompactHeight as l, graphEditorNodeCompactWidth as m, graphEditorNodeMinimizedHeight as n, graphEditorNodeMinimizedWidth as o, graphEditorNodePortRowGap as p, graphEditorNodePortRowHeight as q };
