import * as React from 'react';
import { CSSProperties } from 'react';
import { b as GraphEditorNodeLayoutOptions, f as GraphEditorNodeSize } from './node-metrics-CKAC_WBK.js';
import { b as GraphEditorBounds, A as GraphEditorWireTie, G as GraphEditorAnnotation, y as GraphEditorSelectionState, c as GraphEditorConnectionInput, f as GraphEditorConnectionValidity, a as GraphEditorAnnotationTarget, t as GraphEditorNodeTemplate, h as GraphEditorDocument, s as GraphEditorNode, p as GraphEditorEdge, q as GraphEditorGroup, z as GraphEditorViewport, e as GraphEditorConnectionValidationOptions, j as GraphEditorDocumentDiagnostic } from './types-BUH3ynID.js';
import { b as GraphEditorWireTieChange, G as GraphEditorAnnotationChange } from './wire-ties-CpKugI5J.js';
import { o as GraphEditorSpatialIndex, k as GraphEditorNodeSearchText, a as GraphEditorDependencyDirection, e as GraphEditorDependencyTraceRole, j as GraphEditorNodeSearchResults, i as GraphEditorNodeSearchResult } from './spatial-index-FleGHOZ2.js';
import { GraphEditorCommandId } from './commands.js';
export { getGraphEditorCommandFromKeyboardEvent as getGraphWorkbenchCommandFromKeyboardEvent, getGraphEditorShortcutLabel as getGraphWorkbenchShortcutLabel, graphEditorCommandShortcuts as graphWorkbenchCommandShortcuts, isGraphEditorEditableTarget as isGraphWorkbenchEditableTarget } from './commands.js';
import { G as GraphEditorClipboardPayload } from './clipboard-types-DIc0zIvi.js';
import { GraphEditorLayoutOptions } from './layout.js';
import { a as GraphEditorAlignMode } from './spatial-Cotv9V_1.js';
import { b as GraphEditorOperation } from './align-Bh42s8Sb.js';
import { a as GraphEditorRuntimeState } from './types-BscPzpG2.js';
import { GraphEditorHotkeyOverrides, GraphEditorHotkeyMap, GraphEditorHotkeyId } from './hotkeys.js';
import '@moenarch/editor-core/entities';
import '@moenarch/editor-core/viewport';
import '@moenarch/editor-core/commands';
import '@moenarch/editor-core/hotkeys';
import './constants-_NXtRtPP.js';
import '@moenarch/editor-core/operations';
import './patches.js';
import '@moenarch/editor-core/patches';
import './plugins.js';
import '@moenarch/editor-core/plugins';
import '@moenarch/editor-core/runtime';

type GraphNodeTypeScriptType<TypeScriptType = unknown> = string | {
    label?: string;
    source?: string;
    kind?: string;
    description?: string;
    metadata?: Record<string, unknown>;
    readonly __type?: TypeScriptType;
};
type GraphNodePort<TypeScriptType = unknown> = {
    id: string;
    label: string;
    kind?: string;
    type?: GraphNodeTypeScriptType<TypeScriptType>;
    required?: boolean;
    description?: string;
    badge?: string;
    color?: string;
    metadata?: Record<string, unknown>;
};
type GraphNodeData<Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[], Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[]> = {
    id: string;
    label: string;
    description?: string;
    kind?: string;
    category?: string;
    eyebrow?: string;
    packageLabel?: string;
    status?: "idle" | "running" | "success" | "error" | "warning" | string;
    tone?: "neutral" | "info" | "success" | "warning" | "error" | string;
    variant?: "default" | "compact";
    minimized?: boolean;
    tags?: string[];
    inputs?: Inputs;
    outputs?: Outputs;
    metadata?: Record<string, unknown>;
};
type GraphInputOnlyNodeData<Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[]> = Omit<GraphNodeData<Inputs, []>, "outputs"> & {
    inputs: Inputs;
    outputs?: never;
};
type GraphOutputOnlyNodeData<Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[]> = Omit<GraphNodeData<[], Outputs>, "inputs"> & {
    inputs?: never;
    outputs: Outputs;
};
type GraphNodeSize = GraphEditorNodeSize;
type GraphNodeLayoutOptions = GraphEditorNodeLayoutOptions;
type GraphNodeMenuItem = {
    id: string;
    label: React.ReactNode;
    disabled?: boolean;
    destructive?: boolean;
    onSelect?: (node: GraphNodeData) => void;
};
/**
 * A port's role in the connection gesture in progress (#49):
 *
 * - `origin`: the fixed end of the gesture: the output a new connection starts from, or the
 *   endpoint an edge rewire keeps.
 * - `compatible`: the authoritative connection checker accepts a connection to this port.
 * - `incompatible`: the checker refuses it. The port stays a target, so activating it reports why.
 */
type GraphNodePortConnectionState = "origin" | "compatible" | "incompatible";
type GraphNodePortConnectionTarget = {
    state: GraphNodePortConnectionState;
    /**
     * Why an incompatible port refuses the connection, worded like the rejection the attempt would
     * report. It is the port's tooltip and part of its accessible description.
     */
    message?: string;
};
/**
 * Connection-gesture states of one node's ports by direction and port id. Ports without an entry
 * take no part in the gesture. `GraphCanvas` derives them from `isConnectionValid`.
 */
type GraphNodeConnectionTargets = {
    input?: Readonly<Record<string, GraphNodePortConnectionTarget>>;
    output?: Readonly<Record<string, GraphNodePortConnectionTarget>>;
};
/**
 * How much of a node is drawn (#160). Semantic zoom picks it from the canvas zoom. It never changes
 * a node's geometry, so edges, hit testing and bounds stay put when it changes:
 *
 * - `overview`: structure and identity. The shell with its tone and selection, the label (scaled to
 *   stay legible) and the status icon. No port rows, body, chip, menu or controls; the select
 *   button describes the ports and status to assistive technology instead.
 * - `labels`: header, labels and ports. Inline settings (body, port content and minimized content)
 *   are left out; the body keeps its reserved space as an empty placeholder.
 * - `full`: everything, including inline settings.
 */
type GraphNodeDetailLevel = "overview" | "labels" | "full";
/** Detail levels from least to most detail. */
declare const graphNodeDetailLevels: readonly GraphNodeDetailLevel[];
/** The more detailed of two levels. */
declare function maxGraphNodeDetailLevel(left: GraphNodeDetailLevel, right: GraphNodeDetailLevel): GraphNodeDetailLevel;
/**
 * What an `overview` node no longer draws, as text: its ports and its status. It is the accessible
 * description of the overview node's select button, so reduced detail is never only visual.
 */
declare function describeGraphNodeOverview(node: GraphNodeData): string;
type GraphNodeProps<Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[], Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[]> = React.ComponentProps<"div"> & {
    node: GraphNodeData<Inputs, Outputs>;
    selected?: boolean;
    readOnly?: boolean;
    inputDisabled?: boolean;
    outputDisabled?: boolean;
    showPortColumnHeaders?: boolean;
    /** Shows the category/kind chip (default true); when false only an explicit eyebrow shows. */
    showCategory?: boolean;
    /** Node width override (see `GraphEditorNodeLayoutOptions.nodeWidth`). */
    nodeWidth?: GraphNodeLayoutOptions["nodeWidth"];
    /** @deprecated Minimized nodes are always one line since #48. Accepted and ignored. */
    minimizedLayout?: GraphNodeLayoutOptions["minimizedLayout"];
    /**
     * How much of the node to draw (default `full`, #160); see `GraphNodeDetailLevel`. Geometry is
     * the same at every level. `GraphCanvas` sets it from its semantic zoom.
     */
    detailLevel?: GraphNodeDetailLevel;
    /** Composed content between the header and the ports of an expanded node. */
    body?: React.ReactNode;
    /** Compact content inline in a minimized node's header, after its label. */
    minimizedContent?: React.ReactNode;
    /**
     * Compact single-line content on an expanded node's port row, for example an inline editor for
     * the port's name. It covers the row's label and metadata but not the anchor at the outer edge.
     * Return null for none.
     */
    renderPortContent?: (port: GraphNodePort, direction: "input" | "output") => React.ReactNode;
    /**
     * Replaces the header's select button and label, for example with an inline rename field.
     * Leave undefined for the default title.
     */
    titleContent?: React.ReactNode;
    /** Body height for the geometry model (see `GraphNodeLayoutOptions.nodeBodyHeight`). */
    nodeBodyHeight?: GraphNodeLayoutOptions["nodeBodyHeight"];
    menuItems?: GraphNodeMenuItem[];
    menuLabel?: React.ReactNode;
    /**
     * Extra secondary controls in the node's one action surface (`GraphNodeActions`), before the
     * minimize control and the menu. Like them, they show while the node is hovered, focused or
     * selected, and stay in the tab order otherwise. Compact nodes have no action surface.
     */
    actions?: React.ReactNode;
    /**
     * Connection-gesture states of the node's ports (`GraphCanvas` passes them while a connection
     * or rewire is in progress). Compatible ports are emphasized; incompatible ports are dimmed but
     * keep their rejection message discoverable.
     */
    connectionTargets?: GraphNodeConnectionTargets;
    /**
     * Called when the node's select button is activated. `event.detail` is 0 for keyboard
     * activation; a host that already selects on pointer press can ignore pointer clicks by it.
     */
    onNodeSelect?: (node: GraphNodeData, event: React.MouseEvent<HTMLButtonElement>) => void;
    /**
     * Called when the minimize control toggles. With a controlled `node.minimized` the control only
     * renders when this handler is given, so the rendered node never diverges from the geometry its
     * owner computes from `node.minimized`.
     */
    onMinimizedChange?: (node: GraphNodeData, minimized: boolean) => void;
    onMenuItemSelect?: (item: GraphNodeMenuItem, node: GraphNodeData) => void;
    onInputClick?: (port: GraphNodePort, node: GraphNodeData) => void;
    onOutputClick?: (port: GraphNodePort, node: GraphNodeData) => void;
    onInputPointerUp?: (port: GraphNodePort, node: GraphNodeData, event: React.PointerEvent<HTMLButtonElement>) => void;
    onOutputPointerDown?: (port: GraphNodePort, node: GraphNodeData, event: React.PointerEvent<HTMLButtonElement>) => void;
    onOutputPointerUp?: (port: GraphNodePort, node: GraphNodeData, event: React.PointerEvent<HTMLButtonElement>) => void;
    getInputAriaLabel?: (port: GraphNodePort, node: GraphNodeData) => string;
    getOutputAriaLabel?: (port: GraphNodePort, node: GraphNodeData) => string;
};
type GraphInputOnlyNodeProps<Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[]> = Omit<GraphNodeProps<Inputs, []>, "node" | "outputDisabled" | "onOutputClick" | "getOutputAriaLabel"> & {
    node: GraphInputOnlyNodeData<Inputs>;
};
type GraphOutputOnlyNodeProps<Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[]> = Omit<GraphNodeProps<[], Outputs>, "node" | "inputDisabled" | "onInputClick" | "getInputAriaLabel"> & {
    node: GraphOutputOnlyNodeData<Outputs>;
};
/**
 * The node-level summary of its ports' connection states: `origin` when the gesture is anchored
 * on the node, otherwise `compatible` when any port accepts the connection, otherwise
 * `incompatible` when its candidate ports all refuse it, and undefined outside a gesture.
 */
declare function getGraphNodeConnectionTargetState(targets: GraphNodeConnectionTargets | undefined): GraphNodePortConnectionState | undefined;
declare function getGraphNodePortTypeLabel(port: GraphNodePort): string | undefined;
declare function getGraphNodePortTypeSource(port: GraphNodePort): string | undefined;
declare function getGraphNodeSize(node: GraphNodeData, options?: GraphNodeLayoutOptions): GraphNodeSize;
declare function getGraphNodeBodyHeight(node: GraphNodeData, options?: GraphNodeLayoutOptions): number;
declare function getGraphNodePortCenterOffset(node: GraphNodeData, portIndex: number, options?: GraphNodeLayoutOptions, direction?: "input" | "output"): number;

declare function GraphNode({ node, selected, readOnly, inputDisabled, outputDisabled, showPortColumnHeaders, showCategory, detailLevel, body, minimizedContent, renderPortContent, titleContent, nodeBodyHeight, nodeWidth, minimizedLayout: _minimizedLayout, menuItems, menuLabel, actions, connectionTargets, onNodeSelect, onMinimizedChange, onMenuItemSelect, onInputClick, onOutputClick, onInputPointerUp, onOutputPointerDown, onOutputPointerUp, getInputAriaLabel, getOutputAriaLabel, className, style, ...props }: GraphNodeProps): React.JSX.Element;

type GraphNodeBodyProps = React.ComponentProps<"div"> & {
    /** Height reserved by the node geometry model; the body never grows past it. */
    height: number;
};
/**
 * Composition slot for domain content between a node's header and its ports. It is not a drag
 * surface (#46): pointer interaction inside it never starts a node drag unless a descendant
 * declares one with `GraphNodeDragHandle`, and graph shortcuts ignore its content, so form
 * controls and text selection behave normally without stopping event propagation.
 */
declare function GraphNodeBody({ height, className, style, children, ...props }: GraphNodeBodyProps): React.JSX.Element;

type GraphNodeActionsProps = React.ComponentProps<"div">;
/**
 * A node's one surface for secondary actions (#49): `GraphNode` renders consumer `actions`, the
 * action menu here. It is contextual: visible while the node is hovered,
 * keyboard-focused or selected, or while one of its menus is open. Otherwise it is transparent but
 * keeps its place and tab stops, so Tab still reaches every action and reveals it.
 *
 * It must render inside a `GraphNode` shell (the `group/graph-node` element).
 */
declare function GraphNodeActions({ className, children, ...props }: GraphNodeActionsProps): React.JSX.Element;

declare function GraphInputOnlyNode<Inputs extends readonly GraphNodePort[] = readonly GraphNodePort[]>({ node, ...props }: GraphInputOnlyNodeProps<Inputs>): React.JSX.Element;

declare function GraphOutputOnlyNode<Outputs extends readonly GraphNodePort[] = readonly GraphNodePort[]>({ node, ...props }: GraphOutputOnlyNodeProps<Outputs>): React.JSX.Element;

type GraphNodeDragHandleProps = React.ComponentProps<"div">;
/**
 * Declares a node drag surface inside consumer content, such as a grip in a composed body or
 * title (#46). Pressing it with a mouse, pen or touch moves the node through the canvas's one drag
 * gesture; interactive elements inside it still never drag. It suppresses text selection and
 * browser touch panning so touch drags reach the canvas.
 */
declare function GraphNodeDragHandle({ className, ...props }: GraphNodeDragHandleProps): React.JSX.Element;

/**
 * Node drag ownership (#46): which parts of a node start a node drag.
 *
 * A press starts a node drag only when its target resolves to a declared drag surface. The
 * nearest ownership marker wins:
 *
 * - `data-graph-node-drag="handle"` declares a drag surface. The default node shell, header and
 *   port area are surfaces; consumers declare more with `GraphNodeDragHandle`.
 * - `data-graph-node-drag="none"` declares content that never drags. Consumer slots (body, title,
 *   port content, minimized content) are `none`.
 * - Interactive elements (native form controls, buttons, links, labels, editable content and
 *   ARIA widget roles) are implicitly `none`, even inside a surface, so typing, toggling,
 *   clicking and selecting text never move the node. An interactive element that should also be
 *   a grip, such as the default title button, carries `data-graph-node-drag="handle"` itself.
 *
 * Unmarked content outside any surface never drags.
 */
/** The attribute that declares node drag ownership on an element and its descendants. */
declare const graphNodeDragAttribute = "data-graph-node-drag";
/** `handle` starts node drags; `none` never does. */
type GraphNodeDragOwnership = "handle" | "none";
/** Elements that own their own pointer interaction and never start a node drag implicitly. */
declare const graphNodeInteractiveSelector: string;
/**
 * Resolves the drag ownership of a pointer target: `handle` when a press there starts a node
 * drag, `none` otherwise. See the module comment for the resolution order.
 */
declare function getGraphNodeDragOwnership(target: EventTarget | null): GraphNodeDragOwnership;
/** Whether a press on `target` starts a node drag. */
declare function isGraphNodeDragTarget(target: EventTarget | null): boolean;
/**
 * Whether `target` is consumer content inside a node: an element within a `none` region (body,
 * title, port or minimized content). That content owns its keyboard input, so graph shortcuts
 * such as Delete and Shift+Arrow ignore it, like editable targets.
 */
declare function isGraphNodeContentTarget(target: EventTarget | null): boolean;

/**
 * Hover for connection drags. A canvas gesture holds pointer capture until release (#178, #185),
 * and while it does the browser sends no `pointerenter`/`pointerleave` (and no `:hover`) to the
 * elements under the pointer. A connection drag still has to reveal targets on the way, such as a
 * collapsed port bundle that opens its socket list. So the canvas hit-tests the pointer on each
 * move of a connection drag and dispatches these events to the nearest element marked with
 * {@link graphConnectionDragHoverAttribute}: `enter` when the pointer reaches it, `leave` when the
 * pointer moves elsewhere or the drag ends. They do not bubble.
 *
 * To make another element react, mark it with the attribute and listen for both events, the same
 * way it would handle `pointerenter`/`pointerleave` from a mouse.
 */
declare const graphConnectionDragHoverAttribute = "data-graph-connection-drag-hover";
declare const graphConnectionDragEnterEvent = "graphconnectiondragenter";
declare const graphConnectionDragLeaveEvent = "graphconnectiondragleave";

/**
 * Deterministic work counters that `GraphCanvas` accumulates when it receives a `workCounters`
 * object. Every value counts units of work (bounds tests, generated paths, index maintenance,
 * DOM measurements, whole-document passes), never time, so equal inputs and interactions yield
 * equal counts. They exist for regression ratchets and diagnostics; they do not change behavior.
 *
 * Counts follow React's computations: StrictMode's double invocation doubles them.
 */
type GraphCanvasWorkCounters = {
    /** Node render plans computed. */
    nodePlans: number;
    /** Node bounds tested by node render plans (every visible node when not culling). */
    nodeCandidates: number;
    /** Nodes rendered, summed over node render plans. */
    nodesRendered: number;
    /** Node detail plans computed: a detail level for every rendered node (#160). */
    nodeDetailPlans: number;
    /**
     * Ports the rendered nodes draw at their detail level, summed over node detail plans. Nodes at
     * `overview` draw none, so semantic zoom shows up here as less detail work.
     */
    portsRendered: number;
    /** Edge render plans computed. */
    edgePlans: number;
    /** Edge curve bounds tested by edge render plans (every visible edge when not culling). */
    edgeCandidates: number;
    /** Edges whose path geometry was generated, summed over geometry passes. */
    edgeGeometry: number;
    /** Node spatial index created or fully rebuilt. */
    nodeIndexBuilds: number;
    /** Node spatial index updated for moved nodes only. */
    nodeIndexUpdates: number;
    /** Node index syncs that kept the index unchanged. */
    nodeIndexReuses: number;
    /** Edge spatial index created or fully rebuilt. */
    edgeIndexBuilds: number;
    /** Edge spatial index updated for edges incident to moved nodes only. */
    edgeIndexUpdates: number;
    /** Edge index syncs that kept the index unchanged. */
    edgeIndexReuses: number;
    /** Drag-snapping candidate queries. */
    snapQueries: number;
    /** Spatial-index candidates visited by drag-snapping queries. */
    snapCandidates: number;
    /** Directional keyboard-navigation queries. */
    navigationQueries: number;
    /** Spatial-index candidates visited by keyboard-navigation queries. */
    navigationCandidates: number;
    /** Marquee selection commits. */
    marqueeQueries: number;
    /** Spatial-index candidates visited by marquee selection. */
    marqueeCandidates: number;
    /** Edge hit tests of a node or payload dragged over the canvas (#200). */
    edgeHitQueries: number;
    /** Edges tested by those hit tests: spatial-index candidates, or the rendered edges. */
    edgeHitCandidates: number;
    /** Node finder queries (#161). */
    nodeSearches: number;
    /** Search entries tested by node finder queries: every searchable node once per query. */
    nodeSearchCandidates: number;
    /** Dependency traces computed (#161). */
    dependencyTraces: number;
    /**
     * Edge-list entries visited by dependency traces: bounded by the edges of the traced nodes,
     * never by the document size.
     */
    dependencyTraceVisits: number;
    /** `measurePorts="dom"` measurement passes. */
    portMeasurementPasses: number;
    /** Port elements measured in the DOM, summed over passes. */
    portMeasurements: number;
    /** Passes over every node in render and interaction paths (spatial-index maintenance excluded). */
    nodeScans: number;
    /** Passes over every edge in render and interaction paths (spatial-index maintenance excluded). */
    edgeScans: number;
};
type GraphCanvasWorkCounter = keyof GraphCanvasWorkCounters;
/** Counter names in a stable order. */
declare const graphCanvasWorkCounterNames: readonly GraphCanvasWorkCounter[];
/** A zeroed counter object to pass as `GraphCanvas` `workCounters`. */
declare function createGraphCanvasWorkCounters(): GraphCanvasWorkCounters;
/** Zeroes every counter in place, so a mounted canvas keeps counting into the same object. */
declare function resetGraphCanvasWorkCounters(counters: GraphCanvasWorkCounters): void;
/** Work done between two snapshots: `after - before` for every counter. */
declare function diffGraphCanvasWorkCounters(after: Readonly<GraphCanvasWorkCounters>, before: Readonly<GraphCanvasWorkCounters>): GraphCanvasWorkCounters;

/** Node count above which automatic virtualization starts culling off-screen nodes. */
declare const graphCanvasVirtualizationDefaultThreshold = 500;
/** Default extra margin, in screen pixels, rendered around the visible viewport. */
declare const graphCanvasVirtualizationDefaultOverscan = 400;
type GraphCanvasVirtualizationOptions = {
    /** Culling activates only when the node count exceeds this value. Defaults to 500. */
    threshold?: number;
    /** Screen-pixel margin rendered around the visible area. Defaults to 400. */
    overscan?: number;
};
/**
 * `true`/omitted: automatic (cull above the default threshold). `false`: never cull. An object
 * keeps automatic behavior with a custom threshold and/or overscan.
 */
type GraphCanvasVirtualization = boolean | GraphCanvasVirtualizationOptions;
type GraphCanvasResolvedVirtualization = {
    enabled: boolean;
    threshold: number;
    overscan: number;
};
declare function resolveGraphCanvasVirtualization(virtualization: GraphCanvasVirtualization | undefined): GraphCanvasResolvedVirtualization;
/** Screen-space viewport of the canvas surface. */
type GraphCanvasVisibleArea = {
    /** Viewport translation and zoom applied to graph content. */
    viewport: {
        x: number;
        y: number;
        zoom: number;
    };
    /** Surface scroll offset in screen pixels. */
    scrollLeft: number;
    scrollTop: number;
    /** Surface client size in screen pixels; non-positive sizes disable culling. */
    width: number;
    height: number;
};
/** Converts the visible surface area into graph-space bounds. */
declare function getGraphCanvasVisibleGraphBounds(area: GraphCanvasVisibleArea): GraphEditorBounds | null;
/** Deterministic work counters for one render plan. */
type GraphCanvasRenderPlanStats = {
    /** Visible (non-hidden) nodes in the document. */
    totalNodes: number;
    /** Nodes whose bounds were tested to build the plan. */
    nodesConsidered: number;
    /** Nodes the plan renders, including pinned nodes. */
    nodesRendered: number;
    /** Pinned nodes that were rendered only because they are pinned. */
    pinnedOutsideViewport: number;
};
type GraphCanvasRenderPlan = {
    /** False when every node renders (small documents, virtualization off, unmeasured surface). */
    culling: boolean;
    /** Rendered node ids; `null` means all nodes render. */
    renderedNodeIds: ReadonlySet<string> | null;
    /** Graph-space bounds used for culling, including overscan; `null` when not culling. */
    queryBounds: GraphEditorBounds | null;
    stats: GraphCanvasRenderPlanStats;
};
type GraphCanvasRenderPlanInput = {
    nodes: readonly GraphCanvasNodeData[];
    hiddenNodeIds: ReadonlySet<string>;
    /** Retained index over the same nodes; required for culling. */
    index: Pick<GraphEditorSpatialIndex, "query" | "getStats"> | null;
    visibleBounds: GraphEditorBounds | null;
    zoom: number;
    virtualization: GraphCanvasResolvedVirtualization;
    /** Nodes that must render regardless of the viewport (focus, drag, connection, keyboard). */
    pinnedNodeIds: Iterable<string>;
    /**
     * Optional lookup of the ids in `nodes` (a `Set`, or a `Map` by id). When given, pinned ids are
     * resolved without a pass over `nodes`.
     */
    nodeIds?: {
        has(id: string): boolean;
    };
};
/**
 * Plans which nodes GraphCanvas renders. Below the threshold (or when virtualization is off or
 * the surface is unmeasured) every node renders, exactly as without virtualization.
 */
declare function planGraphCanvasNodeRender({ nodes, hiddenNodeIds, index, visibleBounds, zoom, virtualization, pinnedNodeIds, nodeIds, }: GraphCanvasRenderPlanInput): GraphCanvasRenderPlan;
/** Graph-space margin around an edge curve: half the 16px hit stroke. */
declare const graphCanvasEdgeCurveMargin = 8;
/**
 * Bounds of the cubic curve GraphCanvas draws between two port points: the convex hull of its
 * control points, expanded by `graphCanvasEdgeCurveMargin`. Every point of the rendered edge and
 * its hit stroke lies inside.
 */
declare function getGraphCanvasEdgeCurveBounds(source: {
    x: number;
    y: number;
}, target: {
    x: number;
    y: number;
}): GraphEditorBounds;
/** Deterministic work counters for one edge render plan. */
type GraphCanvasEdgeRenderPlanStats = {
    /** Visible (non-hidden) edges. */
    totalEdges: number;
    /** Edges whose curve bounds were tested to build the plan. */
    edgesConsidered: number;
    /** Edges the plan renders, i.e. edges whose geometry GraphCanvas generates. */
    edgesRendered: number;
    /** Pinned edges rendered only because they are pinned. */
    pinnedOutsideViewport: number;
};
type GraphCanvasEdgeRenderPlan = {
    /** False when every visible edge renders. */
    culling: boolean;
    /** Rendered edge ids; `null` means all visible edges render. */
    renderedEdgeIds: ReadonlySet<string> | null;
    stats: GraphCanvasEdgeRenderPlanStats;
};
type GraphCanvasEdgeRenderPlanInput = {
    /** Visible edges, i.e. without hidden edges. */
    edges: readonly Pick<GraphCanvasEdge, "id">[];
    /** Retained index over the same edges' curve bounds; required for culling. */
    index: Pick<GraphEditorSpatialIndex, "query" | "getStats"> | null;
    /** Culling bounds of the node render plan (`queryBounds`); `null` renders every edge. */
    queryBounds: GraphEditorBounds | null;
    /** Edges that must render regardless of the viewport (selected, hovered, rewired). */
    pinnedEdgeIds: Iterable<string>;
    /**
     * Optional lookup of the ids in `edges` (a `Set`, or a `Map` by id). When given, pinned ids are
     * resolved without a pass over `edges`.
     */
    edgeIds?: {
        has(id: string): boolean;
    };
};
/**
 * Plans which edges GraphCanvas renders. Edge culling follows node culling: when the node plan
 * culls, only edges whose curve bounds intersect its culling bounds render (including edges whose
 * endpoints are both culled but whose curve crosses the viewport), plus pinned edges. Otherwise
 * every visible edge renders.
 */
declare function planGraphCanvasEdgeRender({ edges, index, queryBounds, pinnedEdgeIds, edgeIds, }: GraphCanvasEdgeRenderPlanInput): GraphCanvasEdgeRenderPlan;

/**
 * Semantic zoom (#160): how much of each node `GraphCanvas` draws at the current zoom.
 *
 * - `overview` (below `labelsZoom`): graph structure and node identity. Node shells with tone,
 *   selection, status and a label that stays legible; edges keep a readable stroke.
 * - `labels` (from `labelsZoom`): headers, labels and ports, so connections can be read and made.
 * - `full` (from `fullZoom`): everything, including inline settings (node bodies, port content and
 *   minimized content).
 *
 * Levels never change geometry: every node keeps the size and port anchors of
 * `getGraphEditorNodeGeometry`, so edges, hit testing, snapping, bounds and the minimap are the
 * same at every level, and a level change moves nothing. Manual minimize/restore is a separate,
 * persisted presentation that applies at every level.
 */
type GraphCanvasDetailLevel = GraphNodeDetailLevel;
type GraphCanvasSemanticZoomOptions = {
    /** Default true. When false, every node is drawn at `full` detail at every zoom. */
    enabled?: boolean;
    /** Zoom from which nodes show labels and ports; below it they show the overview (0.6). */
    labelsZoom?: number;
    /** Zoom from which nodes show inline settings (0.75). */
    fullZoom?: number;
    /**
     * How far (in zoom) past a threshold the zoom must move before the level changes back (0.03),
     * so a zoom resting on a threshold, or a jittery pinch, never flips the level back and forth.
     */
    hysteresis?: number;
};
/** `true`/`undefined` for the default thresholds, `false` to turn it off, or options. */
type GraphCanvasSemanticZoom = boolean | GraphCanvasSemanticZoomOptions;
type GraphCanvasResolvedSemanticZoom = Required<GraphCanvasSemanticZoomOptions>;
/** Default semantic zoom thresholds. */
declare const graphCanvasSemanticZoomDefaults: Readonly<GraphCanvasResolvedSemanticZoom>;
/**
 * Fills in defaults and repairs invalid values: thresholds must be positive and `labelsZoom` never
 * exceeds `fullZoom` (equal thresholds skip the `labels` level).
 */
declare function resolveGraphCanvasSemanticZoom(option: GraphCanvasSemanticZoom | undefined): GraphCanvasResolvedSemanticZoom;
/**
 * The canvas detail level at `zoom`. Pass the `previous` level for stable transitions: the
 * previous level holds while the zoom stays within `hysteresis` of its range, so the level only
 * changes once the zoom has clearly crossed a threshold. Without a previous level, the thresholds
 * decide alone. A non-finite or non-positive zoom keeps the previous level.
 */
declare function getGraphCanvasDetailLevel(zoom: number, semanticZoom: GraphCanvasResolvedSemanticZoom, previous?: GraphCanvasDetailLevel | null): GraphCanvasDetailLevel;
/**
 * The level one node is drawn at: the canvas level, adjusted per node by the host's
 * `getNodeDetailLevel` strategy, then raised to `revealed` for nodes that interaction needs in
 * more detail (focus, connection gestures). Raising never lowers a level.
 */
declare function getGraphCanvasNodeDetailLevel(canvasLevel: GraphCanvasDetailLevel, hostLevel: GraphCanvasDetailLevel | undefined, revealed: GraphCanvasDetailLevel | undefined): GraphCanvasDetailLevel;

/**
 * Surface gesture bindings (#191): which physical input on the empty canvas starts which generic
 * gesture. `GraphCanvas` owns every gesture; a host only chooses the inputs, as plain serializable
 * data it can store in an input profile or derive from shared input bindings
 * (`getGraphCanvasSurfaceGesturesFromBindings`). Touch and keyboard input are not mapped here.
 */
/** A modifier key a rule can require or forbid. */
type GraphCanvasModifierKey = "ctrl" | "shift" | "alt" | "meta";
/** Per key: `true` must be held, `false` must not be held, omitted matches either. */
type GraphCanvasModifierMatch = Partial<Record<GraphCanvasModifierKey, boolean>>;
/** The modifier keys held during an input event. */
type GraphCanvasModifierState = Record<GraphCanvasModifierKey, boolean>;
/**
 * What a wheel turn over the canvas does. `none` leaves the event to the browser (native scrolling
 * of the surface); `pan-x` and `pan-y` pan along one axis, taking the other axis's delta when the
 * device reports only that one (a vertical wheel pans horizontally); `pan` pans along both axes
 * (trackpads); `zoom` zooms around the pointer.
 */
type GraphCanvasWheelAction = "none" | "pan-x" | "pan-y" | "pan" | "zoom";
/**
 * What a primary-button drag that starts on the empty canvas does. `none` starts no gesture: the
 * press can still be a click that clears the selection. `wire-tie` draws a tie stroke when the
 * canvas edits wire ties.
 */
type GraphCanvasSurfaceDragAction = "none" | "pan" | "marquee" | "wire-tie";
type GraphCanvasSurfaceGestureRule<TAction extends string> = {
    /** Omitted: any modifiers. */
    modifiers?: GraphCanvasModifierMatch;
    action: TAction;
};
/**
 * How a wheel delta zooms. `step` zooms by a fixed 10% per wheel event, whatever its size;
 * `continuous` zooms in proportion to the delta (`exp(-deltaY * 0.002)` per pixel), which suits
 * high-resolution wheels and trackpad pinches.
 */
type GraphCanvasWheelZoom = "step" | "continuous";
/**
 * Inputs of the empty-canvas gestures. Rules are checked in order and the first whose modifiers
 * match and whose action the canvas currently allows wins: `pan` needs `enablePan`, `marquee`
 * needs `enableMarqueeSelection`, `zoom` needs `enableWheelZoom`, wheel pans need `enablePan`, and
 * `wire-tie` needs editable wire ties. No match means `none`. An omitted field keeps its default
 * from `graphCanvasDefaultSurfaceGestures`.
 */
type GraphCanvasSurfaceGestures = {
    wheel?: readonly GraphCanvasSurfaceGestureRule<GraphCanvasWheelAction>[];
    drag?: readonly GraphCanvasSurfaceGestureRule<GraphCanvasSurfaceDragAction>[];
    wheelZoom?: GraphCanvasWheelZoom;
};
/**
 * The built-in mapping: Ctrl or Cmd + wheel zooms in steps and a plain wheel scrolls natively;
 * Alt + drag draws a tie stroke, Shift, Ctrl or Cmd + drag draws a marquee, and a plain drag pans
 * (or draws a marquee when panning is off).
 */
declare const graphCanvasDefaultSurfaceGestures: {
    readonly wheel: readonly [{
        readonly modifiers: {
            readonly ctrl: true;
        };
        readonly action: "zoom";
    }, {
        readonly modifiers: {
            readonly meta: true;
        };
        readonly action: "zoom";
    }];
    readonly drag: readonly [{
        readonly modifiers: {
            readonly alt: true;
        };
        readonly action: "wire-tie";
    }, {
        readonly modifiers: {
            readonly shift: true;
        };
        readonly action: "marquee";
    }, {
        readonly modifiers: {
            readonly ctrl: true;
        };
        readonly action: "marquee";
    }, {
        readonly modifiers: {
            readonly meta: true;
        };
        readonly action: "marquee";
    }, {
        readonly action: "pan";
    }, {
        readonly action: "marquee";
    }];
    readonly wheelZoom: "step";
};
/** Which gesture actions the canvas allows right now; `none` is always allowed. */
type GraphCanvasSurfaceGestureAvailability = {
    pan: boolean;
    marquee: boolean;
    zoom: boolean;
    wireTie: boolean;
};
/** The wheel action for the held modifiers. */
declare function resolveGraphCanvasWheelAction(gestures: GraphCanvasSurfaceGestures | undefined, state: GraphCanvasModifierState, available: GraphCanvasSurfaceGestureAvailability): GraphCanvasWheelAction;
/** The empty-canvas primary-drag action for the held modifiers. */
declare function resolveGraphCanvasSurfaceDragAction(gestures: GraphCanvasSurfaceGestures | undefined, state: GraphCanvasModifierState, available: GraphCanvasSurfaceGestureAvailability): GraphCanvasSurfaceDragAction;
/** A modifier set as stored by `@moritzbrantner/input-bindings` (omitted keys are not held). */
type GraphCanvasBindingModifiers = {
    ctrl?: boolean;
    alt?: boolean;
    shift?: boolean;
    meta?: boolean;
    altGraph?: boolean;
};
/**
 * The part of an `@moritzbrantner/input-bindings` `Binding` the adapter reads. It is structural, so
 * input-bindings `Binding` values fit without this package depending on input-bindings.
 */
type GraphCanvasSurfaceGestureBinding = {
    action: string;
    sequence: readonly {
        device?: string;
        button?: number;
        modifiers?: GraphCanvasBindingModifiers;
    }[];
};
/**
 * Derives the wheel and drag rules from input bindings. `actions` maps a host action id to the
 * gesture it means. A single-stroke binding of a mapped action becomes a rule for its exact
 * modifiers: a `WheelStroke` (any direction) for a wheel action, a primary `MouseButtonStroke`
 * (button 0) for a drag action. Other bindings, `when` contexts and priorities are ignored; detect
 * conflicts with input-bindings first, because on a conflict the earlier binding wins. Wheel zoom
 * stays a separate preference (`wheelZoom`).
 */
declare function getGraphCanvasSurfaceGesturesFromBindings(bindings: readonly GraphCanvasSurfaceGestureBinding[], actions: Readonly<Record<string, GraphCanvasWheelAction | GraphCanvasSurfaceDragAction>>): {
    wheel: GraphCanvasSurfaceGestureRule<GraphCanvasWheelAction>[];
    drag: GraphCanvasSurfaceGestureRule<GraphCanvasSurfaceDragAction>[];
};

/**
 * Viewport placement for graph bounds. `GraphCanvas` fits the whole graph (Fit view) and brings a
 * found node into view (#161) through this one helper, so both respect the same zoom limits and
 * padding rules. Host chrome such as `GraphWorkbench`'s toolbar reaches the canvas's own zoom and
 * Fit view through `GraphCanvasViewportControl` (#206) instead of placing the viewport itself.
 */
/**
 * The canvas's viewport commands, handed to a host through `GraphCanvas` `viewportControlRef`.
 * Both commit through the canvas's one viewport transition, so a controlled host receives them in
 * `onViewportChange` like a pan or wheel zoom.
 */
type GraphCanvasViewportControl = {
    /**
     * Zooms to `zoom` (clamped to `minZoom`/`maxZoom`), keeping the graph point at the middle of the
     * visible surface in place, as the canvas toolbar's zoom buttons do.
     */
    zoomTo: (zoom: number) => void;
    /**
     * Fits the visible graph (nodes, group frames or collapsed group cards, wire ties and notes)
     * into the visible surface with padding, within `minZoom` and `maxZoom`, as the canvas
     * toolbar's Fit view.
     */
    fitView: () => void;
    /**
     * The graph area the surface currently shows, in graph coordinates, or null before it has a
     * size. A host places new content in view with it, such as a new note (#218).
     */
    getVisibleBounds?: () => GraphEditorBounds | null;
};
/** The visible part of the canvas surface, in surface pixels (the scroll offset included). */
type GraphCanvasViewportArea = {
    width: number;
    height: number;
    scrollLeft?: number;
    scrollTop?: number;
};
type GraphCanvasViewportForBoundsOptions = {
    minZoom: number;
    maxZoom: number;
    /** Screen pixels kept free around the bounds. Default 48. */
    padding?: number;
    /**
     * The zoom to use when the padded bounds fit at it. Without it, the zoom fits the padded bounds
     * to the area. Either way the result stays within `minZoom` and `maxZoom`.
     */
    zoom?: number;
    /** `start` puts the bounds at the padded top-left corner; `center` centers them. Default `start`. */
    align?: "start" | "center";
};
/** The smallest bounds holding every one of `boxes`, or `null` when there are none. */
declare function getGraphCanvasBoundsUnion(boxes: Iterable<GraphEditorBounds>): GraphEditorBounds | null;
/** The default padding of `getGraphCanvasViewportForBounds`. */
declare const graphCanvasViewportPadding = 48;
/**
 * The viewport that shows `bounds` (graph coordinates) in `area`. Bounds larger than the area at
 * `minZoom` are centered (or start-aligned) and overflow equally, so the part in view is the
 * bounds' middle (or corner) rather than empty canvas.
 */
declare function getGraphCanvasViewportForBounds(bounds: GraphEditorBounds, area: GraphCanvasViewportArea, { minZoom, maxZoom, padding, zoom, align, }: GraphCanvasViewportForBoundsOptions): {
    x: number;
    y: number;
    zoom: number;
};
/**
 * Whether `bounds` (graph coordinates) lie inside `area` at `viewport` with `padding` screen pixels
 * to spare, so bringing them into view needs no pan.
 */
declare function isGraphCanvasBoundsInView(bounds: GraphEditorBounds, viewport: {
    x: number;
    y: number;
    zoom: number;
}, area: GraphCanvasViewportArea, padding?: number): boolean;

type GraphCanvasPort<TypeScriptType = unknown> = GraphNodePort<TypeScriptType>;
type GraphCanvasNodeData<Inputs extends readonly GraphCanvasPort[] = GraphCanvasPort[], Outputs extends readonly GraphCanvasPort[] = GraphCanvasPort[]> = GraphNodeData<Inputs, Outputs> & {
    x: number;
    y: number;
};
type GraphCanvasEdge = {
    id: string;
    sourceNodeId: string;
    sourcePortId: string;
    targetNodeId: string;
    targetPortId: string;
    color?: string;
    status?: "idle" | "running" | "success" | "error" | "warning" | string;
    metadata?: Record<string, unknown>;
};
type GraphCanvasGroup = {
    id: string;
    label: string;
    nodeIds: string[];
    minimized?: boolean;
};
type GraphCanvasSelection = {
    type: "node";
    id: string;
    node: GraphCanvasNodeData;
} | {
    type: "edge";
    id: string;
    edge: GraphCanvasEdge;
} | {
    type: "group";
    id: string;
} | null;
type GraphCanvasConnectionValidityInput = GraphEditorConnectionInput & {
    nodes: GraphCanvasNodeData[];
    edges: GraphCanvasEdge[];
    ignoreEdgeId?: string;
};
type GraphCanvasConnectionValidity = GraphEditorConnectionValidity;
type GraphCanvasViewport = {
    x: number;
    y: number;
    zoom: number;
};
type GraphCanvasConnection = GraphEditorConnectionInput;
type GraphCanvasDisconnectReason = "edge-delete" | "edge-double-click" | "endpoint-detach" | "node-delete" | "rewire";
/** How the refused connection was attempted: a pointer drop or a port activation (keyboard/click). */
type GraphCanvasConnectionAttemptInput = "pointer" | "keyboard";
/**
 * A connection attempt that the authoritative checker (`isConnectionValid`) refused. The canvas
 * never re-validates: `validity` is exactly what the checker returned, including any host
 * `message`.
 */
type GraphCanvasConnectionRejection = {
    /** `create` for a new connection, `rewire` when an existing edge endpoint was moved. */
    operation: "create" | "rewire";
    input: GraphCanvasConnectionAttemptInput;
    connection: GraphCanvasConnection;
    /** The rewired edge, for `operation: "rewire"`. */
    edgeId?: string;
    validity: GraphCanvasConnectionValidity;
    /** The sentence the canvas shows and announces. */
    message: string;
};
/**
 * The fixed end of a dropped connection drag: the port a new connection started from, or the end
 * of a rewired Edge that stayed attached. `direction` is that port's side, so `"output"` asks for
 * a target input and `"input"` for a source output.
 */
type GraphCanvasConnectionEndpoint = {
    nodeId: string;
    portId: string;
    direction: GraphCanvasPortDirection;
};
/**
 * A connection drag released away from any port it could connect to (#193), reported so a host
 * can offer contextual creation (a node search, then create-and-connect) without tracking the
 * gesture itself.
 */
type GraphCanvasConnectionDrop = {
    /** `create` for a new connection drag, `rewire` for a dragged endpoint of an existing Edge. */
    operation: "create" | "rewire";
    /** The port the drag is still attached to. */
    endpoint: GraphCanvasConnectionEndpoint;
    /** The rewired Edge, for `operation: "rewire"`. */
    edge?: GraphCanvasEdge;
    /** `canvas` for the empty workspace (edges and group frames included), `node` for a node. */
    target: "canvas" | "node";
    /** The node under the release point, for `target: "node"`. */
    nodeId?: string;
    /** The group frame under the release point, when an empty-canvas drop lies inside one. */
    groupId?: string;
    /** Release point in client (viewport) pixels, for placing a host menu. */
    clientPoint: GraphCanvasPoint;
    /** Release point in graph coordinates at the current pan and zoom, for placing a new node. */
    graphPoint: GraphCanvasPoint;
    /** The releasing pointer's type: `mouse`, `pen` or `touch`. */
    pointerType: string;
};
/**
 * What is dragged onto an Edge (#200): one node of the canvas, or an external HTML drag-and-drop
 * payload such as a palette template. During `dragover` browsers expose only
 * `dataTransfer.types`; the data itself is readable once dropped.
 */
type GraphCanvasEdgeDropItem = {
    type: "node";
    nodeId: string;
} | {
    type: "external";
    dataTransfer: DataTransfer | null;
};
/** A dragged node or payload over an Edge, offered to `getNodeDropOnEdge` (#200). */
type GraphCanvasEdgeDropInput = {
    /** The Edge whose path is under the pointer. */
    edge: GraphCanvasEdge;
    item: GraphCanvasEdgeDropItem;
    /** Pointer in graph coordinates at the current pan and zoom. */
    graphPoint: GraphCanvasPoint;
    /** Pointer in client (viewport) pixels, for placing a host menu. */
    clientPoint: GraphCanvasPoint;
    /** The dragging pointer's type: `mouse`, `pen` or `touch` (`mouse` for HTML drag and drop). */
    pointerType: string;
};
/**
 * The host's verdict on inserting the dragged item into an Edge. The canvas never interprets
 * types or ports: it shows the verdict and reports a drop on a `valid` one.
 */
type GraphCanvasEdgeDropVerdict = {
    /** Whether a drop here inserts the item. An invalid verdict previews as refused. */
    valid: boolean;
    /** Short sentence shown beside the preview and announced, such as the refusal reason. */
    label?: string;
    /**
     * The dragged node's input that would receive the Edge's source and its output that would feed
     * the Edge's target; the preview's ghost wires end on them. Omit it when the host will ask the
     * user at the drop (several port pairs) or when the item is not a node yet.
     */
    preview?: {
        inputPortId: string;
        outputPortId: string;
    };
};
/** A node or payload released over an Edge whose verdict was valid (#200). */
type GraphCanvasEdgeDrop = GraphCanvasEdgeDropInput & {
    verdict: GraphCanvasEdgeDropVerdict;
    /**
     * For a dragged node: every node with the dragged positions at release. A host that takes the
     * drop commits these positions with the split, because the canvas then does not call
     * `onNodesChangeEnd`.
     */
    nodes?: GraphCanvasNodeData[];
};
/** How an Edge menu was opened, and where (#200). */
type GraphCanvasEdgeMenuContext = {
    /** `pointer` for a right-click or long-press, `keyboard` for ContextMenu or Shift+F10. */
    input: "pointer" | "keyboard";
    /** The press point, or the middle of the Edge for the keyboard, in graph coordinates. */
    graphPoint: GraphCanvasPoint;
    /** The same point in client (viewport) pixels, for placing a follow-up host menu. */
    clientPoint: GraphCanvasPoint;
};
/** One action in an Edge's context menu. */
type GraphCanvasEdgeMenuItem = {
    id: string;
    label: React.ReactNode;
    disabled?: boolean;
    destructive?: boolean;
    onSelect?: (edge: GraphCanvasEdge, context: GraphCanvasEdgeMenuContext) => void;
};
/** How a group menu was opened, and where (#221). */
type GraphCanvasGroupMenuContext = {
    /**
     * `pointer` for the menu trigger, a right-click or a long-press; `keyboard` for the trigger
     * activated by a key, or ContextMenu or Shift+F10 on a focused frame or card.
     */
    input: "pointer" | "keyboard";
    /**
     * The press point, or for the trigger and the keyboard the menu's anchor: the trigger when it is
     * in view, else the visible part of the frame's header or the card's. Graph coordinates.
     */
    graphPoint: GraphCanvasPoint;
    /** The same point in client (viewport) pixels, for placing a follow-up host menu. */
    clientPoint: GraphCanvasPoint;
};
/** One action in a group's menu (#221). */
type GraphCanvasGroupMenuItem = {
    id: string;
    label: React.ReactNode;
    disabled?: boolean;
    destructive?: boolean;
    onSelect?: (group: GraphCanvasGroup, context: GraphCanvasGroupMenuContext) => void;
};
/** What `renderGroupTitle` draws a title for (#221). */
type GraphCanvasGroupTitleContext = {
    group: GraphCanvasGroup;
    /** Whether the group is drawn as a collapsed card rather than an expanded frame. */
    collapsed: boolean;
    selected: boolean;
    readOnly: boolean;
};
/** The roots and direction of a dependency trace (#161). */
type GraphCanvasDependencyTrace = {
    nodeIds: readonly string[];
    direction: GraphEditorDependencyDirection;
};
type GraphCanvasNodeFinderOptions = {
    /** `false` turns the finder off. Default true. */
    enabled?: boolean;
    /**
     * Host text for a node's search entry: a title, a disambiguating detail line, and more
     * searchable keywords. A host that collapses nodes into one visible node can list the hidden
     * nodes' labels as that node's keywords, so finding a nested node reveals its container.
     */
    getNodeSearchText?: (node: GraphCanvasNodeData) => GraphEditorNodeSearchText | undefined;
    /** Results listed at most (default 50); the status says how many more match. */
    limit?: number;
    /**
     * The zoom a found node is shown at, unless the canvas is already closer or the node needs a
     * smaller zoom to fit (default 1). Always within `minZoom` and `maxZoom`.
     */
    focusZoom?: number;
};
type GraphCanvasProps = Omit<React.ComponentProps<"div">, "onChange"> & {
    nodes: GraphCanvasNodeData[];
    edges: GraphCanvasEdge[];
    /**
     * Groups draw as frames around their members. A group with `minimized: true` is collapsed
     * (#162): its members and internal Edges are not drawn, and one card shows its title, member
     * count and a row per boundary port; crossing Edges stay individual and attach to those rows.
     */
    groups?: GraphCanvasGroup[];
    /**
     * Called when the user collapses (`true`) or expands a group with its frame toggle. Without
     * it, or when read-only, the toggle is not shown and the persisted state only renders.
     */
    onGroupCollapsedChange?: (groupId: string, collapsed: boolean) => void;
    /**
     * Wire ties (#83): visual bundles that route their member Edges through a movable point in
     * graph coordinates. They are layout metadata only; members stay independent Edges. Members
     * that are hidden or not in `edges` are ignored.
     */
    wireTies?: GraphEditorWireTie[];
    /**
     * Receives the next ties and the one change behind them when the user creates, moves, extends,
     * removes or unties. Without it ties render read-only and no tie gesture starts.
     */
    onWireTiesChange?: (wireTies: GraphEditorWireTie[], change: GraphEditorWireTieChange) => void;
    /**
     * Tie tool (controlled): while true, a drag on the empty surface draws a tie stroke across
     * Edges instead of panning, including on touch. Alt+drag draws a stroke without the tool.
     */
    wireTieMode?: boolean;
    /** Called with false when a stroke completes or is cancelled, so a host toggle resets. */
    onWireTieModeChange?: (enabled: boolean) => void;
    /**
     * Canvas notes (#218): plain-text boxes in graph coordinates, optionally attached to a node or
     * group. They are presentation metadata only. A note attached to a hidden node is not drawn;
     * below the `labels` detail level a note shrinks to an icon.
     */
    annotations?: GraphEditorAnnotation[];
    /**
     * Receives the next notes and the one change behind them when the user adds, edits, moves,
     * resizes, attaches, detaches or deletes a note; each completed gesture is one change. Without
     * it notes render read-only.
     */
    onAnnotationsChange?: (annotations: GraphEditorAnnotation[], change: GraphEditorAnnotationChange) => void;
    /** Default true. When false the canvas draws no notes and offers no note controls. */
    enableAnnotations?: boolean;
    /**
     * The note whose text editor is open (controlled), or null. Without it the canvas keeps this
     * state itself; a host that creates a note sets it to open the new note's editor.
     */
    editingAnnotationId?: string | null;
    /** Called when a note's editor opens (its id) or closes (null). */
    onEditingAnnotationIdChange?: (annotationId: string | null) => void;
    onNodesChange?: (nodes: GraphCanvasNodeData[]) => void;
    onNodesChangeEnd?: (nodes: GraphCanvasNodeData[]) => void;
    onEdgesChange?: (edges: GraphCanvasEdge[]) => void;
    selectedNodeId?: string | null;
    selectedEdgeId?: string | null;
    selectedGroupId?: string | null;
    selectedNodeIds?: readonly string[] | null;
    selectedEdgeIds?: readonly string[] | null;
    selectedGroupIds?: readonly string[] | null;
    hiddenNodeIds?: readonly string[];
    hiddenEdgeIds?: readonly string[];
    getNodeDragGroupIds?: (nodeId: string) => readonly string[];
    onNodePointerSelect?: (nodeId: string) => GraphCanvasSelection | undefined;
    onSelectionChange?: (selection: GraphCanvasSelection) => void;
    onSelectionStateChange?: (selection: GraphEditorSelectionState) => void;
    selectionMode?: "single" | "multi";
    readOnly?: boolean;
    defaultZoom?: number;
    zoom?: number;
    onZoomChange?: (zoom: number) => void;
    viewport?: GraphCanvasViewport;
    defaultViewport?: GraphCanvasViewport;
    onViewportChange?: (viewport: GraphCanvasViewport) => void;
    /**
     * Receives the canvas's zoom and Fit view commands (#206), so host chrome (such as
     * `GraphWorkbench`'s toolbar with `showToolbar={false}`) zooms around the middle of the visible
     * surface and fits the visible graph exactly as the canvas's own toolbar does.
     */
    viewportControlRef?: React.Ref<GraphCanvasViewportControl | null>;
    isConnectionValid?: (connection: GraphCanvasConnectionValidityInput) => GraphCanvasConnectionValidity;
    onConnectionStart?: (connection: Pick<GraphCanvasConnection, "sourceNodeId" | "sourcePortId">) => void;
    onConnectionCancel?: () => void;
    /**
     * Called when a connection or rewire drag is released over the empty canvas or a node body,
     * away from any port it could connect to (#193), before the preview clears. It never runs for
     * a tap, a release outside the canvas or over the minimap, a release on a matching port
     * (accepted or refused), Escape, or a cancelled pointer. Return `true` when the host takes the
     * drop, for example to open a node search: the canvas then does nothing else (a new drag does
     * not call `onConnectionCancel`, a rewired Edge is not detached). Otherwise the release behaves
     * as without this callback.
     */
    onConnectionDrop?: (drop: GraphCanvasConnectionDrop) => boolean | void;
    /**
     * Judges a single dragged node, or an external drag-and-drop payload, over an Edge (#200). The
     * canvas hit-tests Edges under the pointer (the dragged node's own Edges excluded) and calls this
     * when the hovered Edge changes. Return a verdict to preview it (highlighted Edge, ghost wires
     * and the label), or null to ignore the Edge. Without it, a dragged node over an Edge previews
     * as valid when `onNodeDropOnEdge` is set; external payloads always need it.
     */
    getNodeDropOnEdge?: (input: GraphCanvasEdgeDropInput) => GraphCanvasEdgeDropVerdict | null;
    /**
     * Called when the item is released over an Edge with a valid verdict. Return `true` to take the
     * drop, for example to split the Edge in one operation or to open a choice at `clientPoint`. A
     * taken node drop skips `onNodesChangeEnd` (`drop.nodes` has the final positions); a taken
     * payload drop stops the `drop` event. Otherwise, and after Escape, a cancelled pointer or an
     * invalid verdict, the release is an ordinary node move or payload drop and the Edge is
     * untouched.
     */
    onNodeDropOnEdge?: (drop: GraphCanvasEdgeDrop) => boolean | void;
    /**
     * Context actions for an Edge (#200), opened by a right-click or a touch long-press on its hit
     * path, or by ContextMenu or Shift+F10 on a focused Edge. An empty list opens nothing.
     */
    getEdgeMenuItems?: (edge: GraphCanvasEdge) => GraphCanvasEdgeMenuItem[];
    /** Heading of the Edge menu (default: the Edge's endpoints, "Source · port → Target · port"). */
    edgeMenuLabel?: React.ReactNode;
    /**
     * Context actions for a group (#221). A non-empty list adds a "…" trigger at the right of the
     * expanded frame's title chip and of the collapsed card's header. A right-click or a touch
     * long-press anywhere on the frame or card opens the menu at the press point, so it stays
     * reachable when the trigger is out of view, and ContextMenu or Shift+F10 on a focused frame or
     * card opens it at the trigger, or at the visible part of the header. Opening selects the group;
     * closing returns focus to the trigger or the frame. An empty list shows no trigger and opens
     * nothing. It is called while rendering each frame, so keep it cheap.
     */
    getGroupMenuItems?: (group: GraphCanvasGroup) => GraphCanvasGroupMenuItem[];
    /** Heading of the group menu (default: the group's label). */
    groupMenuLabel?: React.ReactNode;
    /**
     * Replaces a group's title in the frame's title chip or the card's header (#221), for example
     * with an inline rename field. Return undefined for the default title. The title area is an
     * overlay: presses there never select or drag the group, and keys there are no canvas
     * shortcuts. The frame keeps the group's label as its accessible name.
     */
    renderGroupTitle?: (context: GraphCanvasGroupTitleContext) => React.ReactNode | undefined;
    onConnectionComplete?: (connection: GraphCanvasConnection) => boolean | void;
    onConnectionDisconnect?: (edge: GraphCanvasEdge, reason: GraphCanvasDisconnectReason) => void;
    onConnectionCreate?: (connection: GraphCanvasConnection) => boolean | void;
    onConnectionRewire?: (edge: GraphCanvasEdge, connection: GraphCanvasConnection) => boolean | void;
    onConnectionDelete?: (edge: GraphCanvasEdge, reason: GraphCanvasDisconnectReason) => void;
    /**
     * Called when `isConnectionValid` refuses a pointer or keyboard connection attempt. The canvas
     * also shows the rejection in its polite status region (`workflow-builder-connection-status`).
     */
    onConnectionReject?: (rejection: GraphCanvasConnectionRejection) => void;
    /**
     * Replaces the shown and announced rejection sentence, for localization or domain wording.
     * Defaults to `describeGraphCanvasConnectionRejection`.
     */
    getConnectionRejectionMessage?: (rejection: Omit<GraphCanvasConnectionRejection, "message">) => string;
    /**
     * Renders the built-in rejection status region (default true). Pass false only when the host
     * already announces `onConnectionReject` in its own live region, to avoid double announcements.
     */
    showConnectionRejectionStatus?: boolean;
    minZoom?: number;
    maxZoom?: number;
    surfaceHeight?: number | string;
    canvasSize?: {
        width: number;
        height: number;
    };
    showMiniMap?: boolean;
    /**
     * Draws the theme's dot grid (`--editor-canvas-grid`) on the canvas background, following pan
     * and zoom (default true). The background itself is always `--editor-canvas`.
     */
    showGrid?: boolean;
    showToolbar?: boolean;
    showPortColumnHeaders?: boolean;
    /**
     * Shows the category/kind chip in node headers (default true). When false, a node shows a chip
     * only for an explicit `eyebrow`, keeping descriptive metadata off the node face.
     */
    showNodeCategory?: boolean;
    /** Per-node width override for every geometry consumer; `undefined` keeps the default. */
    getNodeWidth?: (node: GraphCanvasNodeData) => number | undefined;
    /**
     * @deprecated Since #48 a minimized node is always one line with its port anchors on the left
     * and right edges (the former `inline` layout). Accepted and ignored.
     */
    minimizedNodeLayout?: "stacked" | "inline";
    enableMarqueeSelection?: boolean;
    /** Turns off panning: empty-canvas drag pans and wheel pans alike. */
    enablePan?: boolean;
    enableWheelZoom?: boolean;
    /**
     * Which modifier-and-wheel or modifier-and-drag input starts which empty-canvas gesture (#191):
     * plain serializable data, for example derived from shared input bindings with
     * `getGraphCanvasSurfaceGesturesFromBindings`. Omitted fields keep
     * `graphCanvasDefaultSurfaceGestures`. Touch and keyboard input are unaffected.
     */
    surfaceGestures?: GraphCanvasSurfaceGestures;
    toolbarLabel?: React.ReactNode;
    measurePorts?: "auto" | "dom" | "deterministic";
    /**
     * Viewport node culling. Automatic by default: only when the node count exceeds `threshold`
     * (default 500) are off-screen nodes left out of the DOM, keeping `overscan` screen pixels
     * (default 400) around the visible area. Focused, dragged, connection and keyboard-target
     * nodes always render. `false` always renders every node.
     */
    virtualization?: GraphCanvasVirtualization;
    /**
     * Semantic zoom (#160): how much of each node is drawn at the current zoom. On by default:
     * below `labelsZoom` (0.6) nodes show their overview (shell, tone, selection, status and a
     * legible label), from it labels and ports, and from `fullZoom` (0.75) inline settings too.
     * `hysteresis` (0.03) keeps the level from flipping on a threshold. Levels never change
     * geometry, so nothing moves when the level changes. The focused node is always drawn in full
     * and the nodes of a connection gesture at least with ports. `false` always draws full detail.
     */
    semanticZoom?: GraphCanvasSemanticZoom;
    /**
     * Per-node detail strategy: the level to draw `node` at when the canvas is at `level`, for
     * example `full` for a preview node that stays useful at a small zoom. Return `undefined` for
     * the canvas level. Focus and connection gestures can still raise it.
     */
    getNodeDetailLevel?: (node: GraphCanvasNodeData, level: GraphCanvasDetailLevel) => GraphCanvasDetailLevel | undefined;
    /** Called after the canvas detail level changes, with the new level. */
    onDetailLevelChange?: (level: GraphCanvasDetailLevel) => void;
    /**
     * Node finder (#161): searches the existing nodes by label, id, category, group and host text,
     * and brings the chosen node into view, selected and focused. On by default (Ctrl/Cmd+F on the
     * canvas, or the toolbar's Find button); `false` turns it off. Hidden nodes are never results.
     */
    nodeFinder?: boolean | GraphCanvasNodeFinderOptions;
    /** Controlled open state of the node finder. */
    nodeFinderOpen?: boolean;
    /** Called when the finder asks to open (Ctrl/Cmd+F, toolbar) or close (Escape, a choice). */
    onNodeFinderOpenChange?: (open: boolean) => void;
    /**
     * Dependency trace (#161), controlled: the root nodes and direction whose dependency paths are
     * highlighted while unrelated nodes and connections are dimmed. `null` shows no trace. Roots that
     * are not in `nodes` are ignored. Tracing never edits the document.
     */
    dependencyTrace?: GraphCanvasDependencyTrace | null;
    /** Uncontrolled initial dependency trace. */
    defaultDependencyTrace?: GraphCanvasDependencyTrace | null;
    /**
     * Called when the trace changes from the canvas: a direction toggle or the toolbar's trace
     * buttons, or `null` when it is cleared (the clear button or Escape).
     */
    onDependencyTraceChange?: (trace: GraphCanvasDependencyTrace | null) => void;
    /**
     * Diagnostics: a counter object (`createGraphCanvasWorkCounters()`) that the canvas increments
     * with deterministic work counts (plans, candidates, index maintenance, DOM port measurements,
     * whole-document passes) while it renders and handles interactions. Never affects behavior.
     */
    workCounters?: GraphCanvasWorkCounters;
    /**
     * Domain content rendered inside expanded nodes between the header and the ports. GraphCanvas
     * keeps owning selection, dragging, connections and geometry; the body never starts a drag.
     */
    renderNodeBody?: (context: GraphCanvasNodeBodyContext) => React.ReactNode;
    /** Height of `renderNodeBody` content per node; required for deterministic geometry. */
    getNodeBodyHeight?: (node: GraphCanvasNodeData) => number;
    /**
     * Compact domain content shown inline in a minimized node's header, next to its label. It fits
     * the fixed minimized geometry and, like the body, never starts a node drag.
     */
    renderMinimizedNodeContent?: (context: GraphCanvasNodeBodyContext) => React.ReactNode;
    /** Per-node action menu items (the node's single action surface). */
    getNodeMenuItems?: (node: GraphCanvasNodeData) => GraphNodeMenuItem[];
    /** Label of the node action menu (default "Actions"). */
    nodeMenuLabel?: React.ReactNode;
    /**
     * Extra secondary controls in each node's one action surface, before its minimize control and
     * menu. They show while the node is hovered, focused or selected, and stay in the tab order.
     */
    renderNodeActions?: (context: GraphCanvasNodeBodyContext) => React.ReactNode;
    /**
     * Replaces a node's header title, for example with an inline rename field while renaming.
     * Return undefined for the default title. The title area never starts drags.
     */
    renderNodeTitle?: (context: GraphCanvasNodeBodyContext) => React.ReactNode | undefined;
    /**
     * Compact single-line content on an expanded node's port row, such as an inline name editor
     * (at most `graphEditorNodePortRowHeight` tall). It covers the row's label and metadata but not
     * the anchor at the outer edge. The row keeps its fixed height and the content never starts
     * drags.
     */
    renderPortContent?: (context: GraphCanvasNodeBodyContext & {
        port: GraphCanvasPort;
        direction: "input" | "output";
        /** The port's state in the connection gesture in progress, if it takes part (#49). */
        connectionTarget?: GraphNodePortConnectionTarget;
    }) => React.ReactNode;
};
type GraphCanvasNodeBodyContext = {
    node: GraphCanvasNodeData;
    selected: boolean;
    readOnly: boolean;
    /** Body height reserved by the geometry model. */
    height: number;
};
type GraphCanvasNodeProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
    node: GraphCanvasNodeData;
    selected?: boolean;
    hidden?: boolean;
    /** Stacking order among rendered nodes; each node is its own stacking context. */
    layer?: number;
    readOnly?: boolean;
    pendingConnection?: PendingConnection | null;
    inputsConnectable?: boolean;
    showPortColumnHeaders?: boolean;
    showNodeCategory?: boolean;
    getNodeWidth?: GraphCanvasProps["getNodeWidth"];
    minimizedNodeLayout?: GraphCanvasProps["minimizedNodeLayout"];
    renderNodeBody?: GraphCanvasProps["renderNodeBody"];
    getNodeBodyHeight?: GraphCanvasProps["getNodeBodyHeight"];
    renderMinimizedNodeContent?: GraphCanvasProps["renderMinimizedNodeContent"];
    renderPortContent?: GraphCanvasProps["renderPortContent"];
    getNodeMenuItems?: GraphCanvasProps["getNodeMenuItems"];
    nodeMenuLabel?: GraphCanvasProps["nodeMenuLabel"];
    renderNodeTitle?: GraphCanvasProps["renderNodeTitle"];
    renderNodeActions?: GraphCanvasProps["renderNodeActions"];
    /** Connection-gesture states of the node's ports (see `getGraphCanvasConnectionTargets`). */
    connectionTargets?: GraphNodeConnectionTargets;
    /** How much of the node to draw (default `full`, #160). */
    detailLevel?: GraphCanvasDetailLevel;
    /**
     * The node's part in the active dependency trace (#161): a trace root, on an upstream or
     * downstream path, or `dimmed` when it is on none. Omitted when no trace is active.
     */
    dependencyTrace?: GraphEditorDependencyTraceRole | "dimmed";
    onNodeSelect?: (node: GraphCanvasNodeData) => void;
    onNodeMinimizedChange?: (nodeId: string, minimized: boolean) => void;
    onStartConnection?: (nodeId: string, portId: string) => void;
    onCompleteConnection?: (nodeId: string, portId: string) => void;
    onInputPointerUp?: (event: React.PointerEvent<HTMLButtonElement>, nodeId: string, portId: string) => void;
    onOutputPointerDown?: (event: React.PointerEvent<HTMLButtonElement>, nodeId: string, portId: string) => void;
    onOutputPointerUp?: (event: React.PointerEvent<HTMLButtonElement>, nodeId: string, portId: string) => void;
    onNodePointerDown?: (event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>, node: GraphCanvasNodeData) => void;
};
type GraphCanvasToolbarProps = React.ComponentProps<"div"> & {
    zoom: number;
    minZoom?: number;
    maxZoom?: number;
    /** The canvas's semantic zoom level, shown next to the zoom (#160). */
    detailLevel?: GraphCanvasDetailLevel;
    readOnly?: boolean;
    selectedLabel?: string;
    toolbarLabel?: React.ReactNode;
    onZoomChange?: (zoom: number) => void;
    onFitView?: () => void;
    onDeleteSelection?: () => void;
    /** Opens the node finder (#161). Without it the toolbar shows no Find button. */
    onFindNode?: () => void;
    /** The active dependency trace direction, shown as a pressed trace button. */
    dependencyTraceDirection?: GraphEditorDependencyDirection | null;
    /**
     * Traces the selected nodes upstream or downstream, or clears the trace with `null` (#161).
     * Without it the toolbar shows no trace buttons.
     */
    onTraceDependencies?: (direction: GraphEditorDependencyDirection | null) => void;
    /** Whether nodes are selected to trace from; the trace buttons are disabled otherwise. */
    canTraceDependencies?: boolean;
    /**
     * Adds a note (#218): attached beside the selected node or group, else in the middle of the
     * view, with its editor open. Without it the toolbar shows no Add note button.
     */
    onAddAnnotation?: () => void;
};
type GraphCanvasMiniMapProps = React.ComponentProps<"div"> & {
    nodes: GraphCanvasNodeData[];
    edges?: GraphCanvasEdge[];
    selectedNodeId?: string | null;
    showPortColumnHeaders?: boolean;
    getNodeWidth?: GraphCanvasProps["getNodeWidth"];
    /** @deprecated Ignored; minimized nodes are always one line (#48). */
    minimizedNodeLayout?: GraphCanvasProps["minimizedNodeLayout"];
    /**
     * The canvas's complete node layout options (body heights included). When given, they replace
     * `showPortColumnHeaders` and `getNodeWidth`, so the minimap bounds use the canvas's geometry.
     */
    layoutOptions?: GraphNodeLayoutOptions;
    /** Collapsed group cards (#162), drawn as bars and included in the bounds. */
    collapsedGroups?: ReadonlyArray<{
        groupId: string;
        bounds: GraphEditorBounds;
    }>;
    selectedGroupIds?: readonly string[];
};
type PendingConnection = {
    sourceNodeId: string;
    sourcePortId: string;
};
type GraphCanvasPortDirection = "input" | "output";
type GraphCanvasPoint = {
    x: number;
    y: number;
};
type GraphCanvasKeyboardDirection = "up" | "right" | "down" | "left";

declare function getGraphCanvasConnectionValidity({ nodes, edges, sourceNodeId, sourcePortId, targetNodeId, targetPortId, ignoreEdgeId, }: GraphCanvasConnectionValidityInput): GraphCanvasConnectionValidity;
/**
 * The default rejection sentence: "Cannot connect <source node> <output> to <target node> <input>:
 * <reason>." The reason comes from `describeGraphEditorConnectionRejection`, so a host `message`
 * on the validity is shown verbatim. Labels fall back to ids when an endpoint no longer exists.
 */
declare function describeGraphCanvasConnectionRejection({ nodes, connection, validity, }: {
    nodes: ReadonlyMap<string, GraphCanvasNodeData> | readonly GraphCanvasNodeData[];
    connection: GraphCanvasConnection;
    validity: GraphCanvasConnectionValidity;
}): string;
/**
 * The connection gesture in progress: a new connection from an output (pointer drag or keyboard
 * activation), or a drag of one endpoint of an existing edge.
 */
type GraphCanvasConnectionGesture = {
    type: "new";
    sourceNodeId: string;
    sourcePortId: string;
} | {
    type: "rewire-source" | "rewire-target";
    edge: GraphCanvasEdge;
};
/**
 * Classifies every candidate port of a connection gesture with the authoritative checker
 * (`isConnectionValid`) (#49). Inputs are the candidates of a new connection or a target rewire,
 * outputs those of a source rewire; the fixed end of the gesture is the `origin`. Nothing is
 * inferred from port colors or types: a port is `compatible` exactly when the checker accepts the
 * connection a drop on it would make, and an `incompatible` port carries the rejection sentence
 * from `describeRejection` (default `describeGraphCanvasConnectionRejection`).
 *
 * `candidateNodes` (default `nodes`) limits the classified nodes, for example to rendered ones.
 * Nodes without a participating port have no entry.
 */
declare function getGraphCanvasConnectionTargets({ nodes, edges, gesture, candidateNodes, isConnectionValid, describeRejection, }: {
    nodes: GraphCanvasNodeData[];
    edges: GraphCanvasEdge[];
    gesture: GraphCanvasConnectionGesture;
    candidateNodes?: readonly GraphCanvasNodeData[];
    isConnectionValid?: (input: GraphCanvasConnectionValidityInput) => GraphCanvasConnectionValidity;
    describeRejection?: (connection: GraphCanvasConnection, validity: GraphCanvasConnectionValidity) => string;
}): ReadonlyMap<string, GraphNodeConnectionTargets>;

/**
 * Marks an in-place overlay inside the canvas (#218), such as a note's text editor: input there
 * follows the overlay rule of `isGraphCanvasOverlayTarget`.
 */
declare const graphCanvasOverlayAttribute = "data-graph-canvas-overlay";

/**
 * Wire-tie geometry for `GraphCanvas` (#83). A tie is a movable point in graph coordinates;
 * each live member Edge is routed from its source port through its own slot in the tie to its
 * target port, so the bundle reads as one cable while every Edge keeps a distinct, selectable
 * path. Everything here is a pure function of graph coordinates: zoom and pan never change it.
 */
type Point$1 = {
    x: number;
    y: number;
};
type GraphCanvasWireTie = GraphEditorWireTie;
/** Vertical distance between neighbouring member slots inside a tie, in graph units. */
declare const graphCanvasWireTieSlotSpacing = 8;
/** A member Edge's slot in its tie: the point its routed path passes through. */
type GraphCanvasWireTieRoute = {
    tieId: string;
    point: Point$1;
    slot: number;
    slotCount: number;
};
/**
 * Slot routes for every live member of every tie. Members that are not in `liveEdgeIds` (hidden
 * or missing Edges) take no slot, so a tie never reserves space for, or draws, a dangling Edge.
 */
declare function getGraphCanvasWireTieRoutes(ties: readonly GraphCanvasWireTie[], liveEdgeIds: {
    has(edgeId: string): boolean;
}): ReadonlyMap<string, GraphCanvasWireTieRoute>;
/** Vertical offset of slot `slot` of `count` from the tie center. */
declare function getGraphCanvasWireTieSlotOffset(slot: number, count: number): number;
/** Size of a tie's hit target for `count` live members. */
declare function getGraphCanvasWireTieHandleSize(count: number): {
    width: number;
    height: number;
};
/** Graph-space bounds of a tie's hit target. */
declare function getGraphCanvasWireTieBounds(tie: Pick<GraphCanvasWireTie, "x" | "y">, count: number): GraphEditorBounds;
/** A cubic segment: start, two control points, end. */
type GraphCanvasCubic = readonly [Point$1, Point$1, Point$1, Point$1];
/**
 * The cubic segments GraphCanvas draws for an Edge: one curve from source to target, or two
 * curves meeting horizontally at the tie slot when the Edge is tied.
 */
declare function getGraphCanvasEdgeCubics(source: Point$1, target: Point$1, waypoint?: Point$1 | null): GraphCanvasCubic[];
/** SVG path data for cubic segments. */
declare function getGraphCanvasCubicsPath(cubics: readonly GraphCanvasCubic[]): string;
/**
 * Culling bounds of an Edge's rendered path: the curve bounds of each segment, so a tied Edge
 * whose endpoints are both off-screen still renders where its route crosses the viewport.
 */
declare function getGraphCanvasRoutedEdgeCurveBounds(source: Point$1, target: Point$1, waypoint?: Point$1 | null): GraphEditorBounds;
/** Where a straight stroke first crosses an Edge's rendered path, if it does. */
declare function getGraphCanvasStrokeCrossing(stroke: {
    start: Point$1;
    end: Point$1;
}, cubics: readonly GraphCanvasCubic[]): Point$1 | null;
/**
 * The tie a stroke would create: the crossed Edges ordered along the stroke's vertical extent
 * (then by document order), placed at the mean crossing point, rounded to whole graph units.
 */
declare function planGraphCanvasWireTieFromStroke(stroke: {
    start: Point$1;
    end: Point$1;
}, edges: ReadonlyArray<{
    id: string;
    cubics: readonly GraphCanvasCubic[];
}>): {
    edgeIds: string[];
    position: Point$1;
} | null;
/**
 * Default placement for a tie created from a command: the mean midpoint of the members' ports,
 * with members ordered by that midpoint's height (then by the given order).
 */
declare function planGraphCanvasWireTieFromEndpoints(members: ReadonlyArray<{
    id: string;
    source: Point$1;
    target: Point$1;
}>): {
    edgeIds: string[];
    position: Point$1;
} | null;
/**
 * True when a focused wire tie owns this key (arrows move it, Delete/Backspace remove it). Hosts
 * that capture editor hotkeys above the canvas skip these, so the tie, not the selection, acts.
 */
declare function isGraphCanvasWireTieKeyboardEvent(event: {
    key: string;
    target: EventTarget | null;
}): boolean;

/** A note drawn as an icon below the `labels` detail level: its square size in graph units. */
declare const graphCanvasAnnotationIconSize = 48;
/**
 * True when a focused note owns this key: arrows move it (Shift+arrows resize it), Enter or F2
 * opens its editor, and Delete/Backspace delete it. Hosts that capture editor hotkeys above the
 * canvas skip these, so the note, not the selection, acts. Keys typed in the open editor belong
 * to the editor (an editable target).
 */
declare function isGraphCanvasAnnotationKeyboardEvent(event: {
    key: string;
    target: EventTarget | null;
}): boolean;
/** The bounds a note occupies at a detail level: its box, or its icon below `labels`. */
declare function getGraphCanvasAnnotationBounds(annotation: GraphEditorAnnotation, iconOnly: boolean): GraphEditorBounds;
/**
 * The notes to draw: never one attached to a hidden node (it follows its target out of view);
 * while culling (`queryBounds`), only notes intersecting the rendered area, plus `pinnedIds` (the
 * focused, edited or dragged note), so keyboard focus and an open editor are never unmounted.
 */
declare function getGraphCanvasRenderedAnnotations(annotations: readonly GraphEditorAnnotation[], options?: {
    hiddenNodeIds?: {
        has(id: string): boolean;
    };
    queryBounds?: GraphEditorBounds | null;
    pinnedIds?: readonly (string | null | undefined)[];
    iconOnly?: boolean;
}): GraphEditorAnnotation[];
/** Whether a note follows a hidden node out of view. */
declare function isGraphCanvasAnnotationHidden(annotation: GraphEditorAnnotation, hiddenNodeIds: {
    has(id: string): boolean;
} | undefined): boolean | undefined;
type GraphCanvasAnnotationAttachCandidate = {
    target: GraphEditorAnnotationTarget;
    label: string;
    /** Distance from the note's center to the target's bounds, in graph units. */
    distance: number;
};
/**
 * The nodes and groups a note can be attached to, nearest first (distance from the note's center
 * to each target's bounds; ties by label, then id), at most `limit`. The note's current target is
 * left out.
 */
declare function getGraphCanvasAnnotationAttachCandidates(annotation: GraphEditorAnnotation, targets: Iterable<{
    target: GraphEditorAnnotationTarget;
    label: string;
    bounds: GraphEditorBounds;
}>, limit?: number): GraphCanvasAnnotationAttachCandidate[];

type Point = {
    x: number;
    y: number;
};
/**
 * Screen pixels around an Edge's path within which a dragged node or payload counts as over it
 * (#200). Never less than half the 16px hit stroke in graph units, so what the pointer can click
 * is always a drop target too.
 */
declare const graphCanvasEdgeDropScreenTolerance = 8;
/** The hit tolerance in graph units at `zoom`. */
declare function getGraphCanvasEdgeDropTolerance(zoom: number): number;
/**
 * Distance from `point` to the path drawn through `cubics`, sampled like the tie stroke. A segment
 * whose control-point hull, grown by `limit`, misses the point is skipped, so the result is
 * `Infinity` whenever the path is farther than `limit`.
 */
declare function getGraphCanvasCubicsDistance(point: Point, cubics: readonly GraphCanvasCubic[], limit?: number): number;
/** An Edge offered to the hit test, with the cubic segments GraphCanvas draws for it. */
type GraphCanvasEdgeHitCandidate = {
    id: string;
    cubics: readonly GraphCanvasCubic[];
};
/**
 * The Edge whose drawn path passes closest to `point`, within `tolerance` (graph units). Ties go
 * to the earlier candidate, so document order decides between overlapping Edges. `tested` counts
 * the candidates looked at, for work counters.
 */
declare function findGraphCanvasEdgeNearPoint(point: Point, tolerance: number, candidates: Iterable<GraphCanvasEdgeHitCandidate>): {
    edgeId: string | null;
    distance: number;
    tested: number;
};
/**
 * Where an Edge's menu opens from the keyboard: the middle of its curve, or the tie slot for an
 * Edge routed through a wire tie.
 */
declare function getGraphCanvasEdgeAnchorPoint(cubics: readonly GraphCanvasCubic[]): Point;

/**
 * Marks canvas chrome inside the surface (the node finder and the dependency trace bar, #161):
 * presses there start no canvas gesture, wheels there scroll the chrome, and keys there never move
 * or delete the selection.
 */
declare const graphCanvasChromeAttribute = "data-graph-canvas-chrome";
/** Whether `target` is inside canvas chrome such as the node finder or the trace bar. */
declare function isGraphCanvasChromeTarget(target: EventTarget | null): boolean;
type GraphCanvasResolvedNodeFinder = {
    enabled: boolean;
    getNodeSearchText?: (node: GraphCanvasNodeData) => GraphEditorNodeSearchText | undefined;
    limit: number;
    focusZoom: number;
};
declare const graphCanvasNodeFinderDefaults: {
    readonly enabled: true;
    readonly limit: 50;
    readonly focusZoom: 1;
};
/** Resolves the `nodeFinder` prop: `true` or omitted is on, `false` off; invalid numbers fall back. */
declare function resolveGraphCanvasNodeFinder(nodeFinder: boolean | GraphCanvasNodeFinderOptions | undefined): GraphCanvasResolvedNodeFinder;

type GraphCanvasKeyboardProps = {
    isCancelKeyboardEvent?: (event: React.KeyboardEvent<HTMLDivElement>) => boolean;
    /**
     * Internal: replaces the built-in bare-arrow key matching for directional node navigation, so a
     * host with configurable hotkeys reuses this canvas's spatial index instead of scanning nodes.
     */
    getKeyboardNavigationDirection?: (event: React.KeyboardEvent<HTMLDivElement>) => GraphCanvasKeyboardDirection | null;
};

declare function GraphCanvas({ nodes, edges, groups, onGroupCollapsedChange, wireTies, onWireTiesChange, wireTieMode, onWireTieModeChange, annotations, onAnnotationsChange, enableAnnotations, editingAnnotationId, onEditingAnnotationIdChange, onNodesChange, onNodesChangeEnd, onEdgesChange, selectedNodeId, selectedEdgeId, selectedGroupId, selectedNodeIds, selectedEdgeIds, selectedGroupIds, hiddenNodeIds, hiddenEdgeIds, getNodeDragGroupIds, onNodePointerSelect, onSelectionChange, onSelectionStateChange, selectionMode, readOnly, defaultZoom, zoom, onZoomChange, viewport, defaultViewport, onViewportChange, viewportControlRef, isConnectionValid, onConnectionStart, onConnectionCancel, onConnectionDrop, getNodeDropOnEdge, onNodeDropOnEdge, getEdgeMenuItems, edgeMenuLabel, getGroupMenuItems, groupMenuLabel, renderGroupTitle, onConnectionComplete, onConnectionDisconnect, onConnectionCreate, onConnectionRewire, onConnectionDelete, onConnectionReject, getConnectionRejectionMessage, showConnectionRejectionStatus, isCancelKeyboardEvent, getKeyboardNavigationDirection, minZoom, maxZoom, surfaceHeight, canvasSize, showMiniMap, showGrid, showToolbar, showPortColumnHeaders, showNodeCategory, getNodeWidth, minimizedNodeLayout: _minimizedNodeLayout, enableMarqueeSelection, enablePan, enableWheelZoom, surfaceGestures, toolbarLabel, measurePorts, virtualization, semanticZoom, getNodeDetailLevel, onDetailLevelChange, nodeFinder, nodeFinderOpen, onNodeFinderOpenChange, dependencyTrace, defaultDependencyTrace, onDependencyTraceChange, workCounters, renderNodeBody, getNodeBodyHeight, renderMinimizedNodeContent, renderPortContent, getNodeMenuItems, nodeMenuLabel, renderNodeTitle, renderNodeActions, className, ...props }: GraphCanvasProps & GraphCanvasKeyboardProps): React.JSX.Element;

/**
 * The node finder (#161): a search field over the existing nodes with a results list. Arrow keys
 * move through the results, Enter chooses the active one (the best match by default), and Escape
 * closes without choosing. Choosing never edits the document; the canvas selects and focuses the
 * node. Opening moves focus into the field; `onClose` receives the element focused before, so
 * focus can return there.
 */
declare function GraphCanvasNodeFinder({ search, onChoose, onClose, className, }: {
    search: (query: string) => GraphEditorNodeSearchResults;
    onChoose: (result: GraphEditorNodeSearchResult) => void;
    onClose: (returnFocusTo: Element | null) => void;
    className?: string;
}): React.JSX.Element;
/**
 * The disambiguating line of a result: its detail, its group and its id, so equal labels stay
 * distinguishable.
 */
declare function describeGraphCanvasNodeFinderResult(result: GraphEditorNodeSearchResult): string;

/**
 * The active dependency trace (#161): a polite status sentence that announces the traced paths,
 * direction toggles and a clear button. Escape on the canvas clears the trace too.
 */
declare function GraphCanvasDependencyTraceBar({ description, direction, onDirectionChange, onClear, className, }: {
    description: string;
    direction: GraphEditorDependencyDirection;
    onDirectionChange: (direction: GraphEditorDependencyDirection) => void;
    onClear: () => void;
    className?: string;
}): React.JSX.Element;

declare const GraphCanvasNode: React.MemoExoticComponent<({ node, selected, hidden, layer, readOnly, pendingConnection, inputsConnectable, showPortColumnHeaders, showNodeCategory, getNodeWidth, minimizedNodeLayout: _minimizedNodeLayout, renderNodeBody, getNodeBodyHeight, renderMinimizedNodeContent, renderPortContent, getNodeMenuItems, nodeMenuLabel, renderNodeTitle, renderNodeActions, connectionTargets, detailLevel, dependencyTrace, onNodeSelect, onNodeMinimizedChange, onStartConnection, onCompleteConnection, onInputPointerUp, onOutputPointerDown, onOutputPointerUp, onNodePointerDown, className, ...props }: GraphCanvasNodeProps) => React.JSX.Element>;

/**
 * The canvas's single-row toolbar (#224): the title and the zoom controls always show; the other
 * actions collapse, last first, into a "More actions" menu when the row runs out of width, and the
 * detail level text then hides from view (it stays announced). Its height never depends on the
 * width or on the selection, so the canvas below never moves. When even the collapsed row is too
 * wide, it scrolls horizontally.
 */
declare function GraphCanvasToolbar({ zoom, minZoom, maxZoom, detailLevel, readOnly, selectedLabel, toolbarLabel, onZoomChange, onFitView, onDeleteSelection, onFindNode, dependencyTraceDirection, onTraceDependencies, canTraceDependencies, onAddAnnotation, className, ...props }: GraphCanvasToolbarProps): React.JSX.Element;

declare function GraphCanvasMiniMap({ nodes, edges: _edges, selectedNodeId, showPortColumnHeaders, getNodeWidth, minimizedNodeLayout: _minimizedNodeLayout, layoutOptions: canvasLayoutOptions, collapsedGroups, selectedGroupIds, className, ...props }: GraphCanvasMiniMapProps): React.JSX.Element;

type GraphWorkbenchAction = {
    id: GraphEditorCommandId | string;
    label: React.ReactNode;
    icon?: React.ComponentType<{
        className?: string;
    }>;
    /** The first key binding as the reader's keyboard names it, for example `Ctrl+D` or `⌘D`. */
    shortcut?: string;
    /** Every key binding, as an `aria-keyshortcuts` value. */
    keyShortcuts?: string;
    disabled?: boolean;
    destructive?: boolean;
    run: () => void | Promise<void>;
};

type GraphWorkbenchPaletteItem<TData = Record<string, unknown>> = GraphEditorNodeTemplate<TData>;
type GraphWorkbenchPaletteCategoryGroup<TData = Record<string, unknown>> = {
    id: string;
    label: string;
    templates: Array<GraphWorkbenchPaletteItem<TData>>;
    children: Array<GraphWorkbenchPaletteCategoryGroup<TData>>;
};
declare function createGraphWorkbenchPaletteCategoryGroups<TData>(templates: ReadonlyArray<GraphWorkbenchPaletteItem<TData>>): GraphWorkbenchPaletteCategoryGroup<TData>[];
declare function getGraphWorkbenchPaletteCategoryPath<TData>(template: GraphWorkbenchPaletteItem<TData>): string[];
declare function getGraphWorkbenchPaletteTemplateSearchText<TData>(template: GraphWorkbenchPaletteItem<TData>): string;
declare function filterGraphWorkbenchPaletteTemplates<TData>(templates: ReadonlyArray<GraphWorkbenchPaletteItem<TData>>, searchValue: string): readonly GraphWorkbenchPaletteItem<TData>[];

declare const graphWorkbenchOverlayMargin = 12;
type GraphWorkbenchPanelPlacement = "top-left" | "top-right" | "bottom-left" | "bottom-right";
type GraphWorkbenchOverlayPosition = {
    x: number;
    y: number;
} | null;
type GraphWorkbenchPanelState = {
    minimized?: boolean;
    placement?: GraphWorkbenchPanelPlacement;
    position?: GraphWorkbenchOverlayPosition;
};
type GraphWorkbenchPanelBehavior = {
    mode?: "overlay" | "inline" | "external";
    defaultPlacement?: GraphWorkbenchPanelPlacement;
    draggable?: boolean;
    minimizable?: boolean;
    controlledState?: GraphWorkbenchPanelState;
    onStateChange?: (state: GraphWorkbenchPanelState) => void;
};
declare function clampGraphOverlayPosition(position: NonNullable<GraphWorkbenchOverlayPosition>, container: HTMLElement | null, overlay: HTMLElement | null, size?: {
    width: number;
    height: number;
}): {
    x: number;
    y: number;
};
declare function getGraphOverlayMaxHeight(top: number): string;
declare function getGraphPalettePinnedStyle(placement: GraphWorkbenchPanelPlacement): CSSProperties;

type InspectorFieldValue = string | number | boolean | string[] | null | undefined;
type InspectorFieldOption = {
    label: string;
    value: string | number | boolean;
};
type InspectorFieldDefinition = {
    id: string;
    label: string;
    type: "text" | "number" | "slider" | "boolean" | "select" | "textarea" | "code" | "color" | "className" | "custom";
    description?: string;
    min?: number;
    max?: number;
    step?: number;
    /** Number and slider fields: an explicit whole-number domain; fractional values are never committed. */
    integer?: boolean;
    /** Number fields: an optional value; clearing the field commits an empty draft (""). */
    clearable?: boolean;
    placeholder?: string;
    readOnly?: boolean;
    options?: InspectorFieldOption[];
    value?: InspectorFieldValue;
    render?: (value: InspectorFieldValue, onChange: (value: InspectorFieldValue) => void) => React.ReactNode;
};
type InspectorPanelSectionData = {
    id: string;
    title: string;
    description?: string;
    defaultOpen?: boolean;
    fields: InspectorFieldDefinition[];
};
type InspectorPanelProps = Omit<React.ComponentProps<"aside">, "onChange"> & {
    title?: React.ReactNode;
    description?: React.ReactNode;
    sections?: InspectorPanelSectionData[];
    fields?: InspectorFieldDefinition[];
    values?: Record<string, InspectorFieldValue>;
    defaultValues?: Record<string, InspectorFieldValue>;
    readOnly?: boolean;
    validationMessages?: Record<string, React.ReactNode>;
    onValuesChange?: (values: Record<string, InspectorFieldValue>, dirty: boolean) => void;
    onApply?: (values: Record<string, InspectorFieldValue>) => void;
    onReset?: () => void;
};
type InspectorPanelHeaderProps = React.ComponentProps<"div"> & {
    title?: React.ReactNode;
    description?: React.ReactNode;
    dirty?: boolean;
};
type InspectorPanelSectionProps = React.ComponentProps<"section"> & {
    title: React.ReactNode;
    description?: React.ReactNode;
    defaultOpen?: boolean;
};
type InspectorFieldProps = React.ComponentProps<"div"> & {
    field: InspectorFieldDefinition;
    value?: InspectorFieldValue;
    readOnly?: boolean;
    validationMessage?: React.ReactNode;
    onValueChange?: (value: InspectorFieldValue) => void;
};
type InspectorFieldGroupProps = React.ComponentProps<"div">;
type InspectorActionsProps = React.ComponentProps<"div"> & {
    dirty?: boolean;
    readOnly?: boolean;
    onApply?: () => void;
    onReset?: () => void;
};
declare function InspectorPanel({ title, description, sections, fields, values, defaultValues, readOnly, validationMessages, onValuesChange, onApply, onReset, className, ...props }: InspectorPanelProps): React.JSX.Element;

type GraphWorkbenchInspectorSchema<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    getNodeSections?: (node: GraphEditorNode<TNodeData, TPortType>) => InspectorPanelSectionData[];
    getEdgeSections?: (edge: GraphEditorEdge<TEdgeData>) => InspectorPanelSectionData[];
    getGroupSections?: (group: GraphEditorGroup) => InspectorPanelSectionData[];
    applyNodeValues?: (node: GraphEditorNode<TNodeData, TPortType>, values: Record<string, InspectorFieldValue>) => Partial<GraphEditorNode<TNodeData, TPortType>>;
    applyEdgeValues?: (edge: GraphEditorEdge<TEdgeData>, values: Record<string, InspectorFieldValue>) => Partial<GraphEditorEdge<TEdgeData>>;
    applyGroupValues?: (group: GraphEditorGroup, values: Record<string, InspectorFieldValue>) => Partial<GraphEditorGroup>;
};
type GraphWorkbenchActionErrorCode = "import-json" | "copy-selection" | "paste-selection" | "command";
type GraphWorkbenchActionError = {
    id: string;
    code: GraphWorkbenchActionErrorCode;
    message: string;
    detail?: string;
};
type GraphWorkbenchController<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
    dispatch: (operation: GraphEditorOperation<TNodeData, TEdgeData, TPortType>, options?: {
        merge?: boolean;
    }) => void;
    document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    readOnly: boolean;
    selection: GraphEditorSelectionState;
    selectedNode?: GraphEditorNode<TNodeData, TPortType>;
    selectedEdge?: GraphEditorEdge<TEdgeData>;
    selectedGroup?: GraphEditorGroup;
    diagnostics: GraphEditorDocumentDiagnostic[];
    selectedDiagnostics: GraphEditorDocumentDiagnostic[];
    history: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>["operationHistory"] & {
        canUndo: boolean;
        canRedo: boolean;
    };
    status: {
        actionError: GraphWorkbenchActionError | null;
        clearActionError: () => void;
    };
    palette: {
        groups: Array<GraphWorkbenchPaletteCategoryGroup<TNodeData>>;
        items: ReadonlyArray<GraphWorkbenchPaletteItem<TNodeData>>;
        filteredItems: ReadonlyArray<GraphWorkbenchPaletteItem<TNodeData>>;
        searchValue: string;
        setSearchValue: (value: string) => void;
    };
    view: {
        showPalette: boolean;
        showInspector: boolean;
        showMiniMap: boolean;
        setShowPalette: (show: boolean) => void;
        setShowInspector: (show: boolean) => void;
        setShowMiniMap: (show: boolean) => void;
        /** The canvas's zoom limits (`minZoom`/`maxZoom` props, default 0.5 and 1.75). */
        minZoom: number;
        maxZoom: number;
        /**
         * Zooms to `zoom` around the middle of the visible canvas (#206), through the canvas wired to
         * `viewportControlRef`. Without one, only the zoom changes.
         */
        setZoom: (zoom: number) => void;
        /**
         * Pass to the workbench canvas's `GraphCanvas` `viewportControlRef` (#206), so `setZoom` and
         * `actions.fitView` run the canvas's own zoom and Fit view. `GraphWorkbench` wires it; a host
         * rendering its own `GraphCanvas` for this controller passes it the same way.
         */
        viewportControlRef: React.RefObject<GraphCanvasViewportControl | null>;
        /** Tie tool (#83): the next surface drag draws a tie stroke across connections. */
        wireTieMode: boolean;
        setWireTieMode: (enabled: boolean) => void;
        /** Node finder open state (#161). */
        nodeFinderOpen: boolean;
        setNodeFinderOpen: (open: boolean) => void;
        /** The dependency trace shown on the canvas, or `null` (#161). */
        dependencyTrace: GraphCanvasDependencyTrace | null;
        setDependencyTrace: (trace: GraphCanvasDependencyTrace | null) => void;
        /** Whether canvas notes are on (#218): `enableAnnotations`, default true. */
        annotationsEnabled: boolean;
        /** The note whose text editor is open on the canvas (#218), or null. */
        editingAnnotationId: string | null;
        setEditingAnnotationId: (annotationId: string | null) => void;
    };
    actions: {
        addTemplateNode: (template: GraphWorkbenchPaletteItem<TNodeData>, position?: {
            x: number;
            y: number;
        }) => void;
        appendTemplateNode: (template?: GraphWorkbenchPaletteItem<TNodeData>, sourceNodeId?: string) => void;
        deleteSelection: () => void;
        setSelection: (selection: GraphEditorSelectionState) => void;
        updateDocument: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: GraphWorkbenchCommitOptions) => void;
        undo: () => void;
        redo: () => void;
        copySelection: () => Promise<void>;
        pasteSelection: () => Promise<void>;
        duplicateSelection: () => void;
        selectAll: () => void;
        /**
         * Fits the visible graph (nodes, groups and wire ties) into the canvas with padding, within
         * the canvas's zoom limits (#206), through the canvas wired to `view.viewportControlRef`.
         * Without one, moves the document's top-left corner into view at the default zoom.
         */
        fitView: () => void;
        autoLayout: () => void;
        groupSelection: () => void;
        ungroupSelection: () => void;
        /** Ties the selected connections (or adds them to the one tie already holding some). */
        tieSelection: () => void;
        /** Takes the selected connections out of their ties; the connections stay. */
        untieSelection: () => void;
        /** Opens the node finder (#161). */
        findNode: () => void;
        /**
         * Traces the selected nodes upstream or downstream (#161). Tracing the same nodes the same
         * way again clears the trace. Never edits the document.
         */
        traceSelection: (direction: GraphEditorDependencyDirection) => void;
        clearDependencyTrace: () => void;
        /**
         * Collapses the selected groups and the groups holding selected nodes (#162) as one undoable
         * step. Hidden members leave the selection for their group.
         */
        collapseSelection: () => void;
        /** Expands the selected collapsed groups as one undoable step (#162). */
        expandSelection: () => void;
        /** Collapses or expands `groupIds` as one undoable step, such as from a group's own toggle. */
        setGroupsCollapsed: (groupIds: readonly string[], collapsed: boolean) => void;
        /**
         * Selects `nodeIds`, first expanding the collapsed groups that hide any of them (one undoable
         * step), so a found or referenced node is never selected while invisible.
         */
        revealNodes: (nodeIds: readonly string[]) => void;
        /**
         * Aligns or distributes the selection (#217) as one undoable `graph.align` step: selected
         * nodes, and selected groups (collapsed or not) as whole items whose members keep their
         * shape. `layoutOptions.pinnedNodeIds` never move. Does nothing read-only, with too few items
         * (2 to align, 3 to distribute) or when nothing would move.
         */
        alignSelection: (mode: GraphEditorAlignMode) => void;
        /**
         * Adds a note (#218) as one undoable step and opens its editor: attached beside the primary
         * selected node or group, else in the middle of the visible canvas. Does nothing read-only or
         * when `enableAnnotations` is false.
         */
        addNote: () => void;
        /**
         * Applies one note change (#218) as one undoable step, such as a host's own note controls.
         * Does nothing read-only or when `enableAnnotations` is false.
         */
        changeAnnotations: (change: GraphEditorAnnotationChange) => void;
        /**
         * Imports `file`. Without a file (as the built-in "Import JSON" command runs it), opens the
         * browser's file picker for one JSON file first; cancelling the picker changes nothing.
         */
        importJson: (file?: File) => Promise<void>;
        exportJson: () => void;
        runCommand: (commandId: GraphEditorCommandId | string) => void | Promise<void>;
    };
    commands: GraphWorkbenchAction[];
};
type GraphWorkbenchProps<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    /**
     * Controlled document (when `runtime` is not given). Edits are emitted through
     * `onDocumentChange` and stay only once the host passes them back: after each edit, a `document`
     * that still differs (a rejected edit) or a new `document` resets the workbench to it.
     */
    document?: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    runtime?: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
    nodeTemplates?: ReadonlyArray<GraphEditorNodeTemplate<TNodeData, TPortType>>;
    /**
     * Controlled selection: with any of `selectedNodeIds`, `selectedEdgeIds` or `selectedGroupIds`
     * given, the workbench shows these ids, and edits and undo history start from them. Changes are
     * emitted through `onSelectionStateChange`; fresh arrays with the same ids are not a change.
     */
    selectedNodeIds?: readonly string[] | null;
    selectedEdgeIds?: readonly string[] | null;
    selectedGroupIds?: readonly string[] | null;
    readOnly?: boolean;
    className?: string;
    showMiniMap?: boolean;
    /**
     * `GraphCanvas` `surfaceGestures` (#191): which modifier-and-wheel or modifier-and-drag input
     * pans, zooms or draws a marquee on the empty canvas. Omitted fields keep the defaults.
     */
    surfaceGestures?: GraphCanvasSurfaceGestures;
    /**
     * `GraphCanvas` `semanticZoom` (#160): how much of each node is drawn at the current zoom
     * (overview, labels and ports, full). On by default; `false` always draws full detail.
     */
    semanticZoom?: GraphCanvasSemanticZoom;
    /**
     * `GraphCanvas` `minZoom` and `maxZoom` (#206): the zoom limits of the canvas, the toolbar's
     * zoom buttons and Fit view. Default 0.5 and 1.75.
     */
    minZoom?: number;
    maxZoom?: number;
    /**
     * `GraphCanvas` `nodeFinder` (#161): finding existing nodes (Ctrl/Cmd+F, the toolbar) and the
     * host text they are found by, such as `getNodeSearchText`. On by default; `false` turns it off.
     */
    nodeFinder?: boolean | GraphCanvasNodeFinderOptions;
    /**
     * Canvas notes (#218). On by default: the canvas draws `document.annotations` and the "Add note"
     * command, toolbar button and note controls edit them. `false` hides notes and disables the
     * command; notes already in the document are kept unchanged.
     */
    enableAnnotations?: boolean;
    disableHistory?: boolean;
    initialSelection?: GraphEditorSelectionState | null;
    historyLimit?: number;
    operationHistoryLimit?: number;
    maxHistory?: number;
    inspectorSchema?: GraphWorkbenchInspectorSchema<TNodeData, TEdgeData, TPortType>;
    onDocumentChange?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => void;
    onSelectionStateChange?: (selection: GraphEditorSelectionState) => void;
    onViewportChange?: (viewport: GraphEditorViewport) => void;
    onImportDocument?: (file: File) => Promise<GraphEditorDocument<TNodeData, TEdgeData, TPortType>>;
    onExportDocument?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => void;
    onRuntimeChange?: (runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>) => void;
    onActionError?: (error: GraphWorkbenchActionError) => void;
    onCommand?: (commandId: string) => void;
    connectionValidationOptions?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>;
    createEdge?: (connection: GraphEditorConnectionInput, context: {
        document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
        validity: GraphEditorConnectionValidity;
    }) => GraphEditorEdge<TEdgeData>;
    connectDocument?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, validity: GraphEditorConnectionValidity) => {
        document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
        edge?: GraphEditorEdge<TEdgeData>;
        connected: boolean;
    };
    /**
     * Called when the canvas refuses a pointer or keyboard connection attempt. The rejection carries
     * the validity from `connectionValidationOptions` unchanged, including any host `message`.
     */
    onConnectionReject?: (rejection: GraphCanvasConnectionRejection) => void;
    /** Replaces the rejection sentence the canvas shows and announces. */
    getConnectionRejectionMessage?: (rejection: Omit<GraphCanvasConnectionRejection, "message">) => string;
    /**
     * Normalizes the controlled `document` and documents the workbench commits or imports. Pass a
     * stable function: a new one normalizes the controlled `document` again.
     */
    normalizeDocument?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    /**
     * Replaces the built-in layout. When two or more nodes are selected, `options.nodeIds` lists the
     * selection to arrange; nodes outside it must keep their positions.
     */
    layoutDocument?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, options?: {
        nodeIds?: readonly string[];
    }) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    /**
     * Options for the built-in layout, such as `pinnedNodeIds` or the group mode. The selection to
     * arrange is supplied by the workbench.
     */
    layoutOptions?: Omit<GraphEditorLayoutOptions<TNodeData>, "nodeIds">;
    copySelection?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState) => GraphEditorClipboardPayload<TNodeData, TEdgeData, TPortType> | unknown;
    pasteClipboardPayload?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, payload: unknown) => {
        document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
        nodeIds: string[];
        edgeIds: string[];
        groupIds?: string[];
    };
    duplicateSelection?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState) => {
        document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
        nodeIds: string[];
        edgeIds: string[];
        groupIds?: string[];
    };
    removeSelection?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, selection: GraphEditorSelectionState) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    createGroup?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, nodeIds: readonly string[]) => GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    renderToolbar?: (controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => React.ReactNode;
    renderPalette?: (controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => React.ReactNode;
    renderInspector?: (controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => React.ReactNode;
    renderContextPad?: (controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => React.ReactNode;
    renderCanvasOverlay?: (controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>, context: {
        containerRef: React.RefObject<HTMLDivElement | null>;
    }) => React.ReactNode;
    onCanvasContextMenuCapture?: (event: React.MouseEvent<HTMLDivElement>, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => void;
    onCanvasDoubleClickCapture?: (event: React.MouseEvent<HTMLDivElement>, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => void;
    /**
     * `GraphCanvas` `onConnectionDrop` (#193): a connection or rewire drag released over the empty
     * canvas or a node body. The controller lets the host create and connect in one edit. Return
     * `true` to take the drop; otherwise the canvas cancels the drag or detaches the rewired Edge.
     */
    onConnectionDrop?: (drop: GraphCanvasConnectionDrop, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => boolean | void;
    /** `GraphCanvas` `getNodeDropOnEdge` (#200): the host's verdict on a node or payload over an Edge. */
    getNodeDropOnEdge?: (input: GraphCanvasEdgeDropInput, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => GraphCanvasEdgeDropVerdict | null;
    /**
     * `GraphCanvas` `onNodeDropOnEdge` (#200). Return `true` to take the drop. Commit the split with
     * `controller.actions.updateDocument` (with `drop.nodes` for a dragged node): a recorded commit
     * ends the node drag, so the move and the split are one undo step.
     */
    onNodeDropOnEdge?: (drop: GraphCanvasEdgeDrop, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => boolean | void;
    /** `GraphCanvas` `getEdgeMenuItems` (#200): context actions of an Edge. */
    getEdgeMenuItems?: (edge: GraphCanvasEdge, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => GraphCanvasEdgeMenuItem[];
    /**
     * `GraphCanvas` `getGroupMenuItems` (#221): context actions of a group, from the "…" trigger on
     * its frame or card, a right-click, a touch long-press, or ContextMenu/Shift+F10. Commit edits
     * through `controller.actions`, for example `ungroupSelection` (opening selects the group).
     */
    getGroupMenuItems?: (group: GraphEditorGroup, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => GraphCanvasGroupMenuItem[];
    /** `GraphCanvas` `groupMenuLabel` (#221): heading of the group menu (default: its label). */
    groupMenuLabel?: React.ReactNode;
    /**
     * `GraphCanvas` `renderGroupTitle` (#221): replaces a group's title, for example with an inline
     * rename field. Return undefined for the default title.
     */
    renderGroupTitle?: (context: Omit<GraphCanvasGroupTitleContext, "group"> & {
        group: GraphEditorGroup;
    }, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => React.ReactNode | undefined;
    commands?: GraphWorkbenchAction[] | ((controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => GraphWorkbenchAction[]);
};
type GraphWorkbenchCommitOptions = {
    history?: boolean;
    drag?: "move" | "end";
    selectionAfter?: GraphEditorSelectionState;
};

declare function useGraphWorkbenchController<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>({ document: controlledDocument, runtime: controlledRuntime, nodeTemplates, selectedNodeIds, selectedEdgeIds, selectedGroupIds, readOnly, showMiniMap, minZoom, maxZoom, disableHistory, initialSelection, historyLimit, operationHistoryLimit, maxHistory, onDocumentChange, onSelectionStateChange, onViewportChange, onImportDocument, onExportDocument, onRuntimeChange, onActionError, onCommand, connectionValidationOptions, createEdge, connectDocument: customConnectDocument, normalizeDocument, layoutDocument, layoutOptions, copySelection: customCopySelection, pasteClipboardPayload, duplicateSelection: customDuplicateSelection, removeSelection, createGroup, commands: customCommands, enableAnnotations, }: GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>): GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;

type GraphWorkbenchKeyboardProps = {
    hotkeys?: GraphEditorHotkeyOverrides;
    defaultHotkeys?: GraphEditorHotkeyOverrides;
    onHotkeysChange?: (hotkeys: GraphEditorHotkeyOverrides) => void;
};
declare function GraphWorkbench<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>(props: GraphWorkbenchProps<TNodeData, TEdgeData, TPortType> & GraphWorkbenchKeyboardProps): React.JSX.Element;

declare function GraphWorkbenchCanvas<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>({ controller, hotkeys, showMiniMap, onViewportChange, connectionValidationOptions, createEdge, connectDocument, onConnectionReject, getConnectionRejectionMessage, renderContextPad, renderCanvasOverlay, onCanvasContextMenuCapture, onCanvasDoubleClickCapture, onConnectionDrop, getNodeDropOnEdge, onNodeDropOnEdge, getEdgeMenuItems, getGroupMenuItems, groupMenuLabel, renderGroupTitle, surfaceGestures, semanticZoom, nodeFinder, }: {
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
    hotkeys?: GraphEditorHotkeyMap;
    showMiniMap?: boolean;
    onViewportChange?: (viewport: GraphEditorViewport) => void;
    connectionValidationOptions?: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType>;
    createEdge?: (connection: GraphEditorConnectionInput, context: {
        document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
        validity: GraphEditorConnectionValidity;
    }) => GraphEditorEdge<TEdgeData>;
    connectDocument?: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>, connection: GraphEditorConnectionInput, validity: GraphEditorConnectionValidity) => {
        document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
        edge?: GraphEditorEdge<TEdgeData>;
        connected: boolean;
    };
    onConnectionReject?: (rejection: GraphCanvasConnectionRejection) => void;
    getConnectionRejectionMessage?: (rejection: Omit<GraphCanvasConnectionRejection, "message">) => string;
    renderContextPad?: (controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => React.ReactNode;
    renderCanvasOverlay?: (controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>, context: {
        containerRef: React.RefObject<HTMLDivElement | null>;
    }) => React.ReactNode;
    onCanvasContextMenuCapture?: (event: React.MouseEvent<HTMLDivElement>, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => void;
    onCanvasDoubleClickCapture?: (event: React.MouseEvent<HTMLDivElement>, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => void;
    onConnectionDrop?: (drop: GraphCanvasConnectionDrop, controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>) => boolean | void;
} & Pick<GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>, "getNodeDropOnEdge" | "onNodeDropOnEdge" | "getEdgeMenuItems" | "getGroupMenuItems" | "groupMenuLabel" | "renderGroupTitle" | "surfaceGestures" | "semanticZoom" | "nodeFinder">): React.JSX.Element;

declare function GraphWorkbenchHotkeySettings({ hotkeys, overrides, onHotkeysChange, onResetHotkey, onResetAll, }: {
    hotkeys: GraphEditorHotkeyMap;
    overrides: GraphEditorHotkeyOverrides;
    onHotkeysChange: (id: GraphEditorHotkeyId, hotkeys: readonly string[]) => void;
    onResetHotkey: (id: GraphEditorHotkeyId) => void;
    onResetAll: () => void;
}): React.JSX.Element;

declare function GraphWorkbenchToolbar<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>({ controller }: {
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
}): React.JSX.Element;

declare function GraphWorkbenchPalette<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>({ controller }: {
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
}): React.JSX.Element;

declare function GraphWorkbenchInspector<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>({ controller, inspectorSchema, }: {
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
    inspectorSchema?: GraphWorkbenchInspectorSchema<TNodeData, TEdgeData, TPortType>;
}): React.JSX.Element;

declare function GraphWorkbenchContextPad<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>({ controller }: {
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
}): React.JSX.Element | null;

type GraphWorkbenchAlignMenuProps<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown> = {
    controller: GraphWorkbenchController<TNodeData, TEdgeData, TPortType>;
    /** `toolbar`: an `EditorToolbarButton` trigger; `pad`: a compact icon button. */
    variant: "toolbar" | "pad";
};
/**
 * "Align and distribute" (#217): one menu of the eight align commands, on the workbench toolbar
 * and the context pad, and exported for hosts with their own toolbar (#222). Items are the
 * controller's commands, so labels, shortcuts and enabled state follow the command registry.
 * Read-only workbenches show no menu.
 */
declare function GraphWorkbenchAlignMenu<TNodeData = Record<string, unknown>, TEdgeData = Record<string, unknown>, TPortType = unknown>({ controller, variant }: GraphWorkbenchAlignMenuProps<TNodeData, TEdgeData, TPortType>): React.JSX.Element | null;

declare function GraphWorkbenchOverlayPanel({ children, className }: React.ComponentProps<"div">): React.JSX.Element;

export { GraphCanvas, type GraphCanvasAnnotationAttachCandidate, type GraphCanvasBindingModifiers, type GraphCanvasConnection, type GraphCanvasConnectionAttemptInput, type GraphCanvasConnectionDrop, type GraphCanvasConnectionEndpoint, type GraphCanvasConnectionGesture, type GraphCanvasConnectionRejection, type GraphCanvasConnectionValidity, type GraphCanvasConnectionValidityInput, type GraphCanvasCubic, type GraphCanvasDependencyTrace, GraphCanvasDependencyTraceBar, type GraphCanvasDetailLevel, type GraphCanvasDisconnectReason, type GraphCanvasEdge, type GraphCanvasEdgeDrop, type GraphCanvasEdgeDropInput, type GraphCanvasEdgeDropItem, type GraphCanvasEdgeDropVerdict, type GraphCanvasEdgeHitCandidate, type GraphCanvasEdgeMenuContext, type GraphCanvasEdgeMenuItem, type GraphCanvasEdgeRenderPlan, type GraphCanvasEdgeRenderPlanInput, type GraphCanvasEdgeRenderPlanStats, type GraphCanvasGroup, type GraphCanvasGroupMenuContext, type GraphCanvasGroupMenuItem, type GraphCanvasGroupTitleContext, GraphCanvasMiniMap, type GraphCanvasMiniMapProps, type GraphCanvasModifierMatch, type GraphCanvasModifierState, GraphCanvasNode, type GraphCanvasNodeBodyContext, type GraphCanvasNodeData, GraphCanvasNodeFinder, type GraphCanvasNodeFinderOptions, type GraphCanvasNodeProps, type GraphCanvasPort, type GraphCanvasProps, type GraphCanvasRenderPlan, type GraphCanvasRenderPlanInput, type GraphCanvasRenderPlanStats, type GraphCanvasResolvedNodeFinder, type GraphCanvasResolvedSemanticZoom, type GraphCanvasResolvedVirtualization, type GraphCanvasSelection, type GraphCanvasSemanticZoom, type GraphCanvasSemanticZoomOptions, type GraphCanvasSurfaceDragAction, type GraphCanvasSurfaceGestureAvailability, type GraphCanvasSurfaceGestureBinding, type GraphCanvasSurfaceGestureRule, type GraphCanvasSurfaceGestures, GraphCanvasToolbar, type GraphCanvasToolbarProps, type GraphCanvasViewport, type GraphCanvasViewportArea, type GraphCanvasViewportControl, type GraphCanvasViewportForBoundsOptions, type GraphCanvasVirtualization, type GraphCanvasVirtualizationOptions, type GraphCanvasVisibleArea, type GraphCanvasWheelAction, type GraphCanvasWheelZoom, type GraphCanvasWireTie, type GraphCanvasWireTieRoute, type GraphCanvasWorkCounter, type GraphCanvasWorkCounters, GraphInputOnlyNode, type GraphInputOnlyNodeData, type GraphInputOnlyNodeProps, GraphNode, GraphNodeActions, type GraphNodeActionsProps, GraphNodeBody, type GraphNodeBodyProps, type GraphNodeConnectionTargets, type GraphNodeData, type GraphNodeDetailLevel, GraphNodeDragHandle, type GraphNodeDragHandleProps, type GraphNodeDragOwnership, type GraphNodeLayoutOptions, type GraphNodeMenuItem, type GraphNodePort, type GraphNodePortConnectionState, type GraphNodePortConnectionTarget, type GraphNodeProps, type GraphNodeSize, type GraphNodeTypeScriptType, GraphOutputOnlyNode, type GraphOutputOnlyNodeData, type GraphOutputOnlyNodeProps, GraphWorkbench, type GraphWorkbenchAction, type GraphWorkbenchActionError, type GraphWorkbenchActionErrorCode, GraphWorkbenchAlignMenu, type GraphWorkbenchAlignMenuProps, GraphWorkbenchCanvas, GraphEditorCommandId as GraphWorkbenchCommandId, GraphWorkbenchContextPad, type GraphWorkbenchController, GraphWorkbenchHotkeySettings, GraphWorkbenchInspector, type GraphWorkbenchInspectorSchema, type GraphWorkbenchKeyboardProps, GraphWorkbenchOverlayPanel, type GraphWorkbenchOverlayPosition, GraphWorkbenchPalette, type GraphWorkbenchPaletteCategoryGroup, type GraphWorkbenchPaletteItem, type GraphWorkbenchPanelBehavior, type GraphWorkbenchPanelPlacement, type GraphWorkbenchPanelState, type GraphWorkbenchProps, GraphWorkbenchToolbar, type InspectorActionsProps, type InspectorFieldDefinition, type InspectorFieldGroupProps, type InspectorFieldOption, type InspectorFieldProps, type InspectorFieldValue, InspectorPanel, type InspectorPanelHeaderProps, type InspectorPanelProps, type InspectorPanelSectionData, type InspectorPanelSectionProps, clampGraphOverlayPosition, createGraphCanvasWorkCounters, createGraphWorkbenchPaletteCategoryGroups, describeGraphCanvasConnectionRejection, describeGraphCanvasNodeFinderResult, describeGraphNodeOverview, diffGraphCanvasWorkCounters, filterGraphWorkbenchPaletteTemplates, findGraphCanvasEdgeNearPoint, getGraphCanvasAnnotationAttachCandidates, getGraphCanvasAnnotationBounds, getGraphCanvasBoundsUnion, getGraphCanvasConnectionTargets, getGraphCanvasConnectionValidity, getGraphCanvasCubicsDistance, getGraphCanvasCubicsPath, getGraphCanvasDetailLevel, getGraphCanvasEdgeAnchorPoint, getGraphCanvasEdgeCubics, getGraphCanvasEdgeCurveBounds, getGraphCanvasEdgeDropTolerance, getGraphCanvasNodeDetailLevel, getGraphCanvasRenderedAnnotations, getGraphCanvasRoutedEdgeCurveBounds, getGraphCanvasStrokeCrossing, getGraphCanvasSurfaceGesturesFromBindings, getGraphCanvasViewportForBounds, getGraphCanvasVisibleGraphBounds, getGraphCanvasWireTieBounds, getGraphCanvasWireTieHandleSize, getGraphCanvasWireTieRoutes, getGraphCanvasWireTieSlotOffset, getGraphNodeBodyHeight, getGraphNodeConnectionTargetState, getGraphNodeDragOwnership, getGraphNodePortCenterOffset, getGraphNodePortTypeLabel, getGraphNodePortTypeSource, getGraphNodeSize, getGraphOverlayMaxHeight, getGraphPalettePinnedStyle, getGraphWorkbenchPaletteCategoryPath, getGraphWorkbenchPaletteTemplateSearchText, graphCanvasAnnotationIconSize, graphCanvasChromeAttribute, graphCanvasDefaultSurfaceGestures, graphCanvasEdgeCurveMargin, graphCanvasEdgeDropScreenTolerance, graphCanvasNodeFinderDefaults, graphCanvasOverlayAttribute, graphCanvasSemanticZoomDefaults, graphCanvasViewportPadding, graphCanvasVirtualizationDefaultOverscan, graphCanvasVirtualizationDefaultThreshold, graphCanvasWireTieSlotSpacing, graphCanvasWorkCounterNames, graphConnectionDragEnterEvent, graphConnectionDragHoverAttribute, graphConnectionDragLeaveEvent, graphNodeDetailLevels, graphNodeDragAttribute, graphNodeInteractiveSelector, graphWorkbenchOverlayMargin, isGraphCanvasAnnotationHidden, isGraphCanvasAnnotationKeyboardEvent, isGraphCanvasBoundsInView, isGraphCanvasChromeTarget, isGraphCanvasWireTieKeyboardEvent, isGraphNodeContentTarget, isGraphNodeDragTarget, maxGraphNodeDetailLevel, planGraphCanvasEdgeRender, planGraphCanvasNodeRender, planGraphCanvasWireTieFromEndpoints, planGraphCanvasWireTieFromStroke, resetGraphCanvasWorkCounters, resolveGraphCanvasNodeFinder, resolveGraphCanvasSemanticZoom, resolveGraphCanvasSurfaceDragAction, resolveGraphCanvasVirtualization, resolveGraphCanvasWheelAction, useGraphWorkbenchController };
