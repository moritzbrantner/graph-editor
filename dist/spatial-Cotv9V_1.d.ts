import { h as GraphEditorDocument } from './types-BUH3ynID.js';
import { b as GraphEditorNodeLayoutOptions } from './node-metrics-CKAC_WBK.js';

type GraphEditorAlignment = "left" | "center-x" | "right" | "top" | "center-y" | "bottom";
type GraphEditorDistributionAxis = "horizontal" | "vertical";
type GraphEditorGridOptions = {
    size?: number;
    sizeX?: number;
    sizeY?: number;
    originX?: number;
    originY?: number;
};
type GraphEditorSpatialResult<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    changedNodeIds: string[];
};
declare function nudgeGraphEditorNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeIds: readonly string[], delta: {
    x: number;
    y: number;
}): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType>;
declare function snapGraphEditorNodesToGrid<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeIds: readonly string[], options?: GraphEditorGridOptions): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType>;
/**
 * Aligns the selected nodes on one edge or centre line of their measured bounds. `options` adds
 * whole groups that move as one item and pinned nodes that never move; see
 * `alignGraphEditorItems`.
 */
declare function alignGraphEditorNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeIds: readonly string[], alignment: GraphEditorAlignment, 
/** Node geometry options (port headers, composed body heights) used for node sizes. */
layoutOptions?: GraphEditorNodeLayoutOptions, options?: Pick<GraphEditorAlignOptions, "groupIds" | "pinnedNodeIds">): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType>;
/**
 * Spaces three or more selected nodes evenly along `axis` while keeping the outer span. `options`
 * adds whole groups that move as one item and pinned nodes that never move; see
 * `alignGraphEditorItems`.
 */
declare function distributeGraphEditorNodes<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeIds: readonly string[], axis: GraphEditorDistributionAxis, 
/** Node geometry options (port headers, composed body heights) used for node sizes. */
layoutOptions?: GraphEditorNodeLayoutOptions, options?: Pick<GraphEditorAlignOptions, "groupIds" | "pinnedNodeIds">): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType>;
/**
 * Align and distribute modes (#217). Every mode is also a `GraphEditorCommandId`, so a command,
 * a hotkey, an operation and an operation-log entry all name the same thing.
 */
type GraphEditorAlignMode = `align-${GraphEditorAlignment}` | `distribute-${GraphEditorDistributionAxis}`;
/** Every align and distribute mode, in menu order. */
declare const graphEditorAlignModes: readonly ["align-left", "align-center-x", "align-right", "align-top", "align-center-y", "align-bottom", "distribute-horizontal", "distribute-vertical"];
/** Command, menu and history labels of the align and distribute modes. */
declare const graphEditorAlignModeLabels: Readonly<Record<GraphEditorAlignMode, string>>;
/** What to align: nodes, and groups that move as one item. */
type GraphEditorAlignTargets = {
    nodeIds?: readonly string[];
    /**
     * Groups that move as one item: every member moves by the same offset, so the group keeps its
     * shape. An expanded group is measured by its frame (member bounds plus
     * `graphEditorGroupFramePadding`), a collapsed group (#162) by its card. A selected node that is
     * a member of one of these groups moves with its group.
     */
    groupIds?: readonly string[];
};
type GraphEditorAlignOptions = GraphEditorAlignTargets & {
    /**
     * Nodes that never move. An item holding a pinned node stays put; the first such item in
     * document order is the anchor that the others align to, and pinned items split a distribution
     * into evenly spaced runs between them.
     */
    pinnedNodeIds?: readonly string[];
    /** Node geometry options; pass the ones the canvas draws with so bounds match what is shown. */
    layoutOptions?: GraphEditorNodeLayoutOptions;
};
/** One thing that aligns: a node, or a group whose members move together. */
type GraphEditorAlignItem = {
    type: "node" | "group";
    id: string;
    /** The nodes that move with this item, in group order for a group. */
    nodeIds: string[];
};
/** Items needed before a mode can change anything: 2 to align, 3 to distribute. */
declare function getGraphEditorAlignMinimumItems(mode: GraphEditorAlignMode): number;
/**
 * The items `alignGraphEditorItems` would arrange, in document order (an item's position is that
 * of its first member). Selected groups come first in claiming their members: a node listed by a
 * selected group belongs to that group's item (the first such group in document order), and
 * unknown or memberless ids are ignored.
 */
declare function getGraphEditorAlignItems(document: Pick<GraphEditorDocument<any, any, any>, "nodes" | "groups">, targets: GraphEditorAlignTargets): GraphEditorAlignItem[];
/**
 * Aligns or distributes nodes and groups (#217) and returns the next document and the nodes that
 * moved. Only node positions change: Edges, ports, groups and semantics never do.
 *
 * - `align-*` moves every item so its left edge, horizontal centre, right edge, top edge,
 *   vertical centre or bottom edge lies on the matching line of the items' combined bounds, or,
 *   when an item holds a pinned node, of the first pinned item in document order.
 * - `distribute-*` keeps the first and last items (by leading edge) and every pinned item in place
 *   and spaces the items between them with equal gaps, so items of different sizes end up evenly
 *   spaced rather than evenly centred.
 *
 * Sizes come from the node geometry model (`getGraphEditorNodeSize` with `layoutOptions`). The
 * result is deterministic: ties are broken by document order. Fewer than two items to align, or
 * three to distribute, leave the document unchanged.
 */
declare function alignGraphEditorItems<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, mode: GraphEditorAlignMode, options?: GraphEditorAlignOptions): GraphEditorSpatialResult<TNodeData, TEdgeData, TPortType>;

export { type GraphEditorAlignItem as G, type GraphEditorAlignMode as a, type GraphEditorAlignOptions as b, type GraphEditorAlignTargets as c, type GraphEditorAlignment as d, type GraphEditorDistributionAxis as e, type GraphEditorGridOptions as f, type GraphEditorSpatialResult as g, alignGraphEditorItems as h, alignGraphEditorNodes as i, distributeGraphEditorNodes as j, getGraphEditorAlignItems as k, getGraphEditorAlignMinimumItems as l, graphEditorAlignModeLabels as m, graphEditorAlignModes as n, nudgeGraphEditorNodes as o, snapGraphEditorNodesToGrid as s };
