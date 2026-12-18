"use client";

import type * as React from "react";

import {
  clearGraphEditorSelection,
  describeGraphEditorConnectionRejection,
  findGraphEditorNodeInDirection,
  graphEditorConnectionRejectionFallbackText,
  getGraphEditorGroupBounds,
  getGraphEditorSelectionFromBounds,
  normalizeGraphEditorBounds,
  normalizeGraphEditorSelection,
  replaceGraphEditorSelection,
  updateGraphEditorSelection,
  validateGraphEditorConnection,
  type GraphEditorBounds,
  type GraphEditorConnectionInput,
  type GraphEditorDependencyDirection,
  type GraphEditorDependencyTraceRole,
  type GraphEditorConnectionValidity,
  type GraphEditorDocument,
  type GraphEditorNodeSearchText,
  type GraphEditorSelectionItem,
  type GraphEditorSelectionMode,
  type GraphEditorSelectionState,
  type GraphEditorSpatialIndex,
  type GraphEditorAnnotation,
  type GraphEditorAnnotationChange,
  type GraphEditorWireTie,
  type GraphEditorWireTieChange,
} from "../../core";
import {
  getGraphNodePortCenterOffset,
  getGraphNodeSize,
  type GraphNodeConnectionTargets,
  type GraphNodeData as WorkflowCanvasNodeData,
  type GraphNodeLayoutOptions,
  type GraphNodePort as WorkflowCanvasNodePort,
  type GraphNodeMenuItem,
  type GraphNodePortConnectionTarget,
} from "../nodes";
import type { GraphCanvasVirtualization } from "./render-plan";
import type { GraphCanvasDetailLevel, GraphCanvasSemanticZoom } from "./semantic-zoom";
import type { GraphCanvasSurfaceGestures } from "./surface-gestures";
import type { GraphCanvasViewportControl } from "./viewport";
import type { GraphCanvasWorkCounters } from "./work-counters";

type GraphCanvasPort<TypeScriptType = unknown> = WorkflowCanvasNodePort<TypeScriptType>;

type GraphCanvasNodeData<
  Inputs extends readonly GraphCanvasPort[] = GraphCanvasPort[],
  Outputs extends readonly GraphCanvasPort[] = GraphCanvasPort[],
> = WorkflowCanvasNodeData<Inputs, Outputs> & {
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

type GraphCanvasSelection =
  | { type: "node"; id: string; node: GraphCanvasNodeData }
  | { type: "edge"; id: string; edge: GraphCanvasEdge }
  | { type: "group"; id: string }
  | null;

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

type GraphCanvasDisconnectReason =
  | "edge-delete"
  | "edge-double-click"
  | "endpoint-detach"
  | "node-delete"
  | "rewire";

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
type GraphCanvasEdgeDropItem =
  | { type: "node"; nodeId: string }
  | { type: "external"; dataTransfer: DataTransfer | null };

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
  preview?: { inputPortId: string; outputPortId: string };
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
  onAnnotationsChange?: (
    annotations: GraphEditorAnnotation[],
    change: GraphEditorAnnotationChange,
  ) => void;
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
  isConnectionValid?: (
    connection: GraphCanvasConnectionValidityInput,
  ) => GraphCanvasConnectionValidity;
  onConnectionStart?: (
    connection: Pick<GraphCanvasConnection, "sourceNodeId" | "sourcePortId">,
  ) => void;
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
  getConnectionRejectionMessage?: (
    rejection: Omit<GraphCanvasConnectionRejection, "message">,
  ) => string;
  /**
   * Renders the built-in rejection status region (default true). Pass false only when the host
   * already announces `onConnectionReject` in its own live region, to avoid double announcements.
   */
  showConnectionRejectionStatus?: boolean;
  minZoom?: number;
  maxZoom?: number;
  surfaceHeight?: number | string;
  canvasSize?: { width: number; height: number };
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
  getNodeDetailLevel?: (
    node: GraphCanvasNodeData,
    level: GraphCanvasDetailLevel,
  ) => GraphCanvasDetailLevel | undefined;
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
  renderPortContent?: (
    context: GraphCanvasNodeBodyContext & {
      port: GraphCanvasPort;
      direction: "input" | "output";
      /** The port's state in the connection gesture in progress, if it takes part (#49). */
      connectionTarget?: GraphNodePortConnectionTarget;
    },
  ) => React.ReactNode;
};

export type GraphCanvasNodeBodyContext = {
  node: GraphCanvasNodeData;
  selected: boolean;
  readOnly: boolean;
  /** Body height reserved by the geometry model. */
  height: number;
};

export type GraphCanvasNodeProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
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
  onInputPointerUp?: (
    event: React.PointerEvent<HTMLButtonElement>,
    nodeId: string,
    portId: string,
  ) => void;
  onOutputPointerDown?: (
    event: React.PointerEvent<HTMLButtonElement>,
    nodeId: string,
    portId: string,
  ) => void;
  onOutputPointerUp?: (
    event: React.PointerEvent<HTMLButtonElement>,
    nodeId: string,
    portId: string,
  ) => void;
  onNodePointerDown?: (
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
    node: GraphCanvasNodeData,
  ) => void;
};

export type GraphCanvasToolbarProps = React.ComponentProps<"div"> & {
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

export type GraphCanvasMiniMapProps = React.ComponentProps<"div"> & {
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
  collapsedGroups?: ReadonlyArray<{ groupId: string; bounds: GraphEditorBounds }>;
  selectedGroupIds?: readonly string[];
};

type PendingConnection = {
  sourceNodeId: string;
  sourcePortId: string;
};

type GraphCanvasConnectionDrag =
  | {
      type: "new";
      sourceNodeId: string;
      sourcePortId: string;
      startPoint: GraphCanvasPoint;
      pointerPoint: GraphCanvasPoint;
      started: boolean;
      targetNodeId?: string;
      targetPortId?: string;
      targetValid?: boolean;
      targetValidity?: GraphCanvasConnectionValidity;
    }
  | {
      type: "rewire-source";
      edge: GraphCanvasEdge;
      startPoint: GraphCanvasPoint;
      pointerPoint: GraphCanvasPoint;
      targetNodeId?: string;
      targetPortId?: string;
      targetValid?: boolean;
      targetValidity?: GraphCanvasConnectionValidity;
    }
  | {
      type: "rewire-target";
      edge: GraphCanvasEdge;
      startPoint: GraphCanvasPoint;
      pointerPoint: GraphCanvasPoint;
      targetNodeId?: string;
      targetPortId?: string;
      targetValid?: boolean;
      targetValidity?: GraphCanvasConnectionValidity;
    };

type GraphCanvasPortDirection = "input" | "output";

type GraphCanvasPoint = {
  x: number;
  y: number;
};

type GraphCanvasKeyboardDirection = "up" | "right" | "down" | "left";

type GraphCanvasPortPointMap = Record<string, GraphCanvasPoint>;

type DragState = {
  nodeId: string;
  nodeIds: string[];
  startX: number;
  startY: number;
  originalX: number;
  originalY: number;
  originalPositions: Record<string, GraphCanvasPoint>;
  /**
   * Selection a release without movement commits. A press on a node that is already part of a
   * multi-selection keeps the selection so all of it can be dragged; a plain click on that node
   * still narrows the selection to it.
   */
  clickSelection?: GraphEditorSelectionState;
} | null;

type MarqueeState = {
  startPoint: GraphCanvasPoint;
  pointerPoint: GraphCanvasPoint;
  selectionBefore: GraphEditorSelectionState;
  mode: GraphEditorSelectionMode;
} | null;

type PanState = {
  startX: number;
  startY: number;
  viewport: GraphCanvasViewport;
} | null;

const graphCanvasSnapDistance = 28;
const graphCanvasConnectionDragThreshold = 4;

function getGraphCanvasConnectionValidity({
  nodes,
  edges,
  sourceNodeId,
  sourcePortId,
  targetNodeId,
  targetPortId,
  ignoreEdgeId,
}: GraphCanvasConnectionValidityInput): GraphCanvasConnectionValidity {
  return validateGraphEditorConnection(
    { nodes, edges } as unknown as GraphEditorDocument,
    {
      sourceNodeId,
      sourcePortId,
      targetNodeId,
      targetPortId,
    },
    {
      ...(ignoreEdgeId === undefined ? {} : { ignoreEdgeId }),
      arePortsCompatible(sourcePort, targetPort) {
        const sourceType = getGraphCanvasPortTypeSource(sourcePort);
        const targetType = getGraphCanvasPortTypeSource(targetPort);
        return !sourceType || !targetType || sourceType === targetType;
      },
    },
  );
}

/**
 * The default rejection sentence: "Cannot connect <source node> <output> to <target node> <input>:
 * <reason>." The reason comes from `describeGraphEditorConnectionRejection`, so a host `message`
 * on the validity is shown verbatim. Labels fall back to ids when an endpoint no longer exists.
 */
function describeGraphCanvasConnectionRejection({
  nodes,
  connection,
  validity,
}: {
  nodes: ReadonlyMap<string, GraphCanvasNodeData> | readonly GraphCanvasNodeData[];
  connection: GraphCanvasConnection;
  validity: GraphCanvasConnectionValidity;
}) {
  const getNode = (nodeId: string) =>
    "get" in nodes
      ? (nodes as ReadonlyMap<string, GraphCanvasNodeData>).get(nodeId)
      : (nodes as readonly GraphCanvasNodeData[]).find((node) => node.id === nodeId);
  const describeEndpoint = (
    nodeId: string,
    portId: string,
    direction: GraphCanvasPortDirection,
  ) => {
    const node = getNode(nodeId);
    const port = (direction === "output" ? node?.outputs : node?.inputs)?.find(
      (candidate) => candidate.id === portId,
    );
    return `${node?.label ?? nodeId} ${port?.label ?? portId}`;
  };
  const reason =
    describeGraphEditorConnectionRejection({ ...validity, valid: false }) ??
    graphEditorConnectionRejectionFallbackText;
  return `Cannot connect ${describeEndpoint(
    connection.sourceNodeId,
    connection.sourcePortId,
    "output",
  )} to ${describeEndpoint(connection.targetNodeId, connection.targetPortId, "input")}: ${reason}.`;
}

/**
 * The connection gesture in progress: a new connection from an output (pointer drag or keyboard
 * activation), or a drag of one endpoint of an existing edge.
 */
type GraphCanvasConnectionGesture =
  | { type: "new"; sourceNodeId: string; sourcePortId: string }
  | { type: "rewire-source" | "rewire-target"; edge: GraphCanvasEdge };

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
function getGraphCanvasConnectionTargets({
  nodes,
  edges,
  gesture,
  candidateNodes = nodes,
  isConnectionValid = getGraphCanvasConnectionValidity,
  describeRejection,
}: {
  nodes: GraphCanvasNodeData[];
  edges: GraphCanvasEdge[];
  gesture: GraphCanvasConnectionGesture;
  candidateNodes?: readonly GraphCanvasNodeData[];
  isConnectionValid?: (input: GraphCanvasConnectionValidityInput) => GraphCanvasConnectionValidity;
  describeRejection?: (
    connection: GraphCanvasConnection,
    validity: GraphCanvasConnectionValidity,
  ) => string;
}): ReadonlyMap<string, GraphNodeConnectionTargets> {
  const targets = new Map<string, GraphNodeConnectionTargets>();
  const candidateDirection: GraphCanvasPortDirection =
    gesture.type === "rewire-source" ? "output" : "input";
  const ignoreEdgeId = gesture.type === "new" ? undefined : gesture.edge.id;
  const origin =
    gesture.type === "new"
      ? { nodeId: gesture.sourceNodeId, portId: gesture.sourcePortId, direction: "output" as const }
      : gesture.type === "rewire-target"
        ? {
            nodeId: gesture.edge.sourceNodeId,
            portId: gesture.edge.sourcePortId,
            direction: "output" as const,
          }
        : {
            nodeId: gesture.edge.targetNodeId,
            portId: gesture.edge.targetPortId,
            direction: "input" as const,
          };
  const getConnection = (nodeId: string, portId: string): GraphCanvasConnection =>
    candidateDirection === "input"
      ? {
          sourceNodeId: origin.nodeId,
          sourcePortId: origin.portId,
          targetNodeId: nodeId,
          targetPortId: portId,
        }
      : {
          sourceNodeId: nodeId,
          sourcePortId: portId,
          targetNodeId: origin.nodeId,
          targetPortId: origin.portId,
        };
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const describe =
    describeRejection ??
    ((connection: GraphCanvasConnection, validity: GraphCanvasConnectionValidity) =>
      describeGraphCanvasConnectionRejection({ nodes: nodeById, connection, validity }));

  for (const node of candidateNodes) {
    const ports = (candidateDirection === "input" ? node.inputs : node.outputs) ?? [];
    const portTargets: Record<string, GraphNodePortConnectionTarget> = {};
    for (const port of ports) {
      const connection = getConnection(node.id, port.id);
      const validity = isConnectionValid({ nodes, edges, ...connection, ignoreEdgeId });
      portTargets[port.id] = validity.valid
        ? { state: "compatible" }
        : { state: "incompatible", message: describe(connection, validity) };
    }
    const nodeTargets: GraphNodeConnectionTargets =
      ports.length > 0 ? { [candidateDirection]: portTargets } : {};
    if (node.id === origin.nodeId) {
      nodeTargets[origin.direction] = {
        ...nodeTargets[origin.direction],
        [origin.portId]: { state: "origin" },
      };
    }
    if (nodeTargets.input || nodeTargets.output) {
      targets.set(node.id, nodeTargets);
    }
  }
  return targets;
}

function getGraphCanvasEdgeStatusColor(status: GraphCanvasEdge["status"]) {
  if (status === "error") {
    return "var(--destructive)";
  }
  if (status === "success") {
    return "var(--success)";
  }
  if (status === "running") {
    return "var(--info)";
  }
  return undefined;
}

function getWorkflowEdgeLine(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  edge: GraphCanvasEdge,
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  const sourceNode = nodeById.get(edge.sourceNodeId);
  const targetNode = nodeById.get(edge.targetNodeId);
  const source = sourceNode
    ? getGraphNodePortPoint(sourceNode, "output", edge.sourcePortId, portPoints, layoutOptions)
    : { x: 0, y: 0 };
  const target = targetNode
    ? getGraphNodePortPoint(targetNode, "input", edge.targetPortId, portPoints, layoutOptions)
    : { x: 0, y: 0 };
  const handle = Math.max(48, Math.abs(target.x - source.x) / 2);

  return {
    path: `M ${source.x} ${source.y} C ${source.x + handle} ${source.y}, ${target.x - handle} ${target.y}, ${target.x} ${target.y}`,
  };
}

function getGraphCanvasConnectionPreviewLine(source: GraphCanvasPoint, target: GraphCanvasPoint) {
  const handle = Math.max(48, Math.abs(target.x - source.x) / 2);

  return {
    path: `M ${source.x} ${source.y} C ${source.x + handle} ${source.y}, ${target.x - handle} ${target.y}, ${target.x} ${target.y}`,
  };
}

function getWorkflowConnectionDragLine(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  drag: GraphCanvasConnectionDrag,
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  if (drag.type === "rewire-source") {
    const targetNode = nodeById.get(drag.edge.targetNodeId);
    const target = targetNode
      ? getGraphNodePortPoint(
          targetNode,
          "input",
          drag.edge.targetPortId,
          portPoints,
          layoutOptions,
        )
      : drag.pointerPoint;

    return getGraphCanvasConnectionPreviewLine(drag.pointerPoint, target);
  }

  const sourceNode = nodeById.get(drag.type === "new" ? drag.sourceNodeId : drag.edge.sourceNodeId);
  const sourcePortId = drag.type === "new" ? drag.sourcePortId : drag.edge.sourcePortId;
  const source = sourceNode
    ? getGraphNodePortPoint(sourceNode, "output", sourcePortId, portPoints, layoutOptions)
    : drag.pointerPoint;

  return getGraphCanvasConnectionPreviewLine(source, drag.pointerPoint);
}

function getWorkflowEdgeEndpointPoint(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  edge: GraphCanvasEdge,
  endpoint: "source" | "target",
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  const node = nodeById.get(endpoint === "source" ? edge.sourceNodeId : edge.targetNodeId);

  if (!node) {
    return { x: 0, y: 0 };
  }

  return getGraphNodePortPoint(
    node,
    endpoint === "source" ? "output" : "input",
    endpoint === "source" ? edge.sourcePortId : edge.targetPortId,
    portPoints,
    layoutOptions,
  );
}

function getGraphNodePortPoint(
  node: GraphCanvasNodeData,
  direction: GraphCanvasPortDirection,
  portId: string,
  portPoints: GraphCanvasPortPointMap = {},
  layoutOptions: GraphNodeLayoutOptions = {},
): GraphCanvasPoint {
  const measuredPoint = portPoints[getGraphCanvasPortPointKey(node.id, direction, portId)];

  if (measuredPoint) {
    return measuredPoint;
  }

  // Every presentation (default, compact, minimized) anchors each port through the one geometry
  // model, so edges follow the rendered dots through minimize and restore (#48).
  const size = getGraphNodeSize(node, layoutOptions);
  const x = node.x + (direction === "input" ? 0 : size.width);
  const ports = direction === "input" ? (node.inputs ?? []) : (node.outputs ?? []);
  const portIndex = ports.findIndex((port) => port.id === portId);

  if (portIndex === -1) {
    return {
      x,
      y: node.y + size.height / 2,
    };
  }

  return {
    x,
    y: node.y + getGraphNodePortCenterOffset(node, portIndex, layoutOptions, direction),
  };
}

/**
 * Bounds of `nodes` and `extraBounds` (such as collapsed group cards, #162), always including
 * the origin.
 */
function getWorkflowBounds(
  nodes: GraphCanvasNodeData[],
  layoutOptions: GraphNodeLayoutOptions = {},
  extraBounds: readonly GraphEditorBounds[] = [],
) {
  const xs = nodes.map((node) => node.x);
  const ys = nodes.map((node) => node.y);
  const minX = Math.min(...xs, ...extraBounds.map((bounds) => bounds.x), 0);
  const minY = Math.min(...ys, ...extraBounds.map((bounds) => bounds.y), 0);
  const sizes = nodes.map((node) => getGraphNodeSize(node, layoutOptions));
  const maxX = Math.max(
    ...xs.map((x, index) => x + sizes[index]!.width),
    ...extraBounds.map((bounds) => bounds.x + bounds.width),
    graphNodeSizeFallback().width,
  );
  const maxY = Math.max(
    ...ys.map((y, index) => y + sizes[index]!.height),
    ...extraBounds.map((bounds) => bounds.y + bounds.height),
    graphNodeSizeFallback().height,
  );

  return {
    x: minX,
    y: minY,
    width: Math.max(maxX - minX, 1),
    height: Math.max(maxY - minY, 1),
  };
}

function getGraphCanvasKeyboardDirection(key: string): GraphCanvasKeyboardDirection | null {
  if (key === "ArrowUp") {
    return "up";
  }
  if (key === "ArrowRight") {
    return "right";
  }
  if (key === "ArrowDown") {
    return "down";
  }
  if (key === "ArrowLeft") {
    return "left";
  }

  return null;
}

function getGraphCanvasKeyboardNudgeDelta(
  direction: GraphCanvasKeyboardDirection,
  distance: number,
): GraphCanvasPoint {
  if (direction === "up") {
    return { x: 0, y: -distance };
  }
  if (direction === "right") {
    return { x: distance, y: 0 };
  }
  if (direction === "down") {
    return { x: 0, y: distance };
  }

  return { x: -distance, y: 0 };
}

function getGraphCanvasNodeCenter(
  node: GraphCanvasNodeData,
  layoutOptions: GraphNodeLayoutOptions = {},
): GraphCanvasPoint {
  const size = getGraphNodeSize(node, layoutOptions);
  return {
    x: node.x + size.width / 2,
    y: node.y + size.height / 2,
  };
}

/**
 * Directional keyboard navigation. With a spatial `index` over the same nodes and node sizes, the
 * candidate search is a bounded index query (`findGraphEditorNodeInDirection`) with the same
 * deterministic outcome as the whole-document reference scan used without one.
 */
function getNextGraphCanvasNodeSelection(
  nodes: GraphCanvasNodeData[],
  currentNodeId: string | null,
  direction: GraphCanvasKeyboardDirection,
  layoutOptions: GraphNodeLayoutOptions,
  hiddenNodeIdSet: ReadonlySet<string>,
  index?: Pick<
    GraphEditorSpatialIndex,
    "query" | "getNodeBounds" | "getIndexedBounds" | "getStats"
  > | null,
  nodeById?: ReadonlyMap<string, GraphCanvasNodeData>,
  work?: GraphCanvasWorkCounters,
): GraphCanvasNodeData | null {
  if (work) work.navigationQueries += 1;
  if (!index) {
    if (work) work.nodeScans += 1;
    return getNextGraphCanvasNodeSelectionByScan(
      nodes,
      currentNodeId,
      direction,
      layoutOptions,
      hiddenNodeIdSet,
    );
  }
  const lookup = nodeById ?? new Map(nodes.map((node) => [node.id, node] as const));
  const currentNode =
    currentNodeId && !hiddenNodeIdSet.has(currentNodeId) ? lookup.get(currentNodeId) : undefined;
  if (!currentNode) {
    if (work) work.nodeScans += 1;
    return getFirstGraphCanvasNode(nodes, hiddenNodeIdSet);
  }
  const visitsBefore = work ? index.getStats().candidateVisits : 0;
  const nextNodeId = findGraphEditorNodeInDirection(index, currentNode.id, direction, {
    excludeNodeIds: hiddenNodeIdSet,
  });
  if (work) work.navigationCandidates += index.getStats().candidateVisits - visitsBefore;
  return nextNodeId ? (lookup.get(nextNodeId) ?? null) : null;
}

/** Top-most, then left-most, then first-by-id visible node; the reference scan's fallback. */
function getFirstGraphCanvasNode(
  nodes: readonly GraphCanvasNodeData[],
  hiddenNodeIdSet: ReadonlySet<string>,
) {
  let first: GraphCanvasNodeData | null = null;
  for (const node of nodes) {
    if (hiddenNodeIdSet.has(node.id)) {
      continue;
    }
    if (!first || (node.y - first.y || node.x - first.x || node.id.localeCompare(first.id)) < 0) {
      first = node;
    }
  }
  return first;
}

/** Whole-document reference implementation of directional keyboard navigation. */
function getNextGraphCanvasNodeSelectionByScan(
  nodes: GraphCanvasNodeData[],
  currentNodeId: string | null,
  direction: GraphCanvasKeyboardDirection,
  layoutOptions: GraphNodeLayoutOptions,
  hiddenNodeIdSet: ReadonlySet<string>,
) {
  const visibleNodes = nodes
    .filter((node) => !hiddenNodeIdSet.has(node.id))
    .sort(
      (first, second) =>
        first.y - second.y || first.x - second.x || first.id.localeCompare(second.id),
    );

  if (visibleNodes.length === 0) {
    return null;
  }

  const currentNode =
    (currentNodeId ? visibleNodes.find((node) => node.id === currentNodeId) : null) ?? null;

  if (!currentNode) {
    return visibleNodes[0]!;
  }

  const currentCenter = getGraphCanvasNodeCenter(currentNode, layoutOptions);
  const candidates = visibleNodes.flatMap((node) => {
    if (node.id === currentNode.id) {
      return [];
    }

    const center = getGraphCanvasNodeCenter(node, layoutOptions);
    const primaryDistance =
      direction === "right"
        ? center.x - currentCenter.x
        : direction === "left"
          ? currentCenter.x - center.x
          : direction === "down"
            ? center.y - currentCenter.y
            : currentCenter.y - center.y;

    if (primaryDistance <= 0) {
      return [];
    }

    const perpendicularDistance =
      direction === "right" || direction === "left"
        ? Math.abs(center.y - currentCenter.y)
        : Math.abs(center.x - currentCenter.x);

    return [{ node, perpendicularDistance, primaryDistance }];
  });

  return (
    candidates.sort(
      (first, second) =>
        first.perpendicularDistance - second.perpendicularDistance ||
        first.primaryDistance - second.primaryDistance ||
        first.node.id.localeCompare(second.node.id),
    )[0]?.node ?? null
  );
}

function nudgeGraphCanvasNodes(
  nodes: GraphCanvasNodeData[],
  selectedNodeIds: readonly string[],
  delta: GraphCanvasPoint,
  hiddenNodeIdSet: ReadonlySet<string>,
): GraphCanvasNodeData[] {
  const selectedNodeIdSet = new Set(selectedNodeIds);

  if (selectedNodeIdSet.size === 0) {
    return nodes;
  }

  let moved = false;
  const nextNodes = nodes.map((node) => {
    if (!selectedNodeIdSet.has(node.id) || hiddenNodeIdSet.has(node.id)) {
      return node;
    }

    moved = true;
    return {
      ...node,
      x: node.x + delta.x,
      y: node.y + delta.y,
    };
  });

  return moved ? nextNodes : nodes;
}

/**
 * Graph-space bounds the dragged node would occupy at `position`. Every node that can produce a
 * port snap within `graphCanvasSnapDistance` intersects these bounds expanded by that distance,
 * because port centers lie within node bounds.
 */
function getGraphCanvasSnapQueryBounds(
  node: GraphCanvasNodeData,
  position: GraphCanvasPoint,
  layoutOptions: GraphNodeLayoutOptions = {},
) {
  const size = getGraphNodeSize(node, layoutOptions);
  return { x: position.x, y: position.y, width: size.width, height: size.height };
}

/**
 * Snaps a dragged node to matching ports of `nodes`. GraphCanvas passes only spatial-index
 * candidates near the drag position (see `getGraphCanvasSnapQueryBounds`); passing every other
 * node is the reference scan with the same result.
 */
function getGraphCanvasSnappedNodePosition(
  node: GraphCanvasNodeData,
  nodes: GraphCanvasNodeData[],
  position: GraphCanvasPoint,
  layoutOptions: GraphNodeLayoutOptions = {},
): GraphCanvasPoint {
  let closestSnap: (GraphCanvasPoint & { distance: number }) | null = null;
  const nodeSize = getGraphNodeSize(node, layoutOptions);

  for (const otherNode of nodes) {
    if (otherNode.id === node.id) {
      continue;
    }

    const otherSize = getGraphNodeSize(otherNode, layoutOptions);

    for (const inputMatch of getGraphCanvasPortMatches(node.inputs, otherNode.outputs)) {
      const snap = {
        x: otherNode.x + otherSize.width,
        y:
          otherNode.y +
          getGraphNodePortCenterOffset(otherNode, inputMatch.otherIndex, layoutOptions, "output") -
          getGraphNodePortCenterOffset(node, inputMatch.nodeIndex, layoutOptions, "input"),
      };
      const distance = getWorkflowPointDistance(position, snap);

      if (
        distance <= graphCanvasSnapDistance &&
        (!closestSnap || distance < closestSnap.distance)
      ) {
        closestSnap = { ...snap, distance };
      }
    }

    for (const outputMatch of getGraphCanvasPortMatches(node.outputs, otherNode.inputs)) {
      const snap = {
        x: otherNode.x - nodeSize.width,
        y:
          otherNode.y +
          getGraphNodePortCenterOffset(otherNode, outputMatch.otherIndex, layoutOptions, "input") -
          getGraphNodePortCenterOffset(node, outputMatch.nodeIndex, layoutOptions, "output"),
      };
      const distance = getWorkflowPointDistance(position, snap);

      if (
        distance <= graphCanvasSnapDistance &&
        (!closestSnap || distance < closestSnap.distance)
      ) {
        closestSnap = { ...snap, distance };
      }
    }
  }

  return closestSnap ? { x: closestSnap.x, y: closestSnap.y } : position;
}

function orderedGraphCanvasNodeIds(
  nodes: readonly GraphCanvasNodeData[],
  nodeIds: readonly string[],
) {
  const requestedIds = new Set(nodeIds);
  return nodes.flatMap((node) => (requestedIds.has(node.id) ? [node.id] : []));
}

function getGraphCanvasPortMatches(
  nodePorts: readonly GraphCanvasPort[] | undefined,
  otherPorts: readonly GraphCanvasPort[] | undefined,
) {
  const matches: { nodeIndex: number; otherIndex: number }[] = [];

  nodePorts?.forEach((nodePort, nodeIndex) => {
    otherPorts?.forEach((otherPort, otherIndex) => {
      if (graphCanvasPortsMatch(nodePort, otherPort)) {
        matches.push({ nodeIndex, otherIndex });
      }
    });
  });

  return matches;
}

function graphCanvasPortsMatch(firstPort: GraphCanvasPort, secondPort: GraphCanvasPort) {
  return getGraphCanvasPortMatchKey(firstPort) === getGraphCanvasPortMatchKey(secondPort);
}

function getGraphCanvasPortMatchKey(port: GraphCanvasPort) {
  const typeSource = getGraphCanvasPortTypeSource(port);

  if (typeSource) {
    return `type:${typeSource}`;
  }

  return (port.kind ?? port.id ?? port.label).trim().toLowerCase();
}

function getGraphCanvasPortTypeSource(port: { type?: unknown }) {
  if (!port.type) {
    return undefined;
  }
  if (typeof port.type === "string") {
    return port.type.trim();
  }
  if (typeof port.type !== "object") {
    return undefined;
  }

  const candidate = port.type as { source?: unknown; kind?: unknown };
  const source = candidate.source ?? candidate.kind;
  return typeof source === "string" ? source.trim() : undefined;
}

function getWorkflowPointDistance(firstPoint: GraphCanvasPoint, secondPoint: GraphCanvasPoint) {
  return Math.hypot(firstPoint.x - secondPoint.x, firstPoint.y - secondPoint.y);
}

function measureGraphCanvasPortPoints(
  viewport: HTMLElement,
  zoom: number,
  work?: GraphCanvasWorkCounters,
): GraphCanvasPortPointMap {
  if (work) work.portMeasurementPasses += 1;
  const viewportRect = viewport.getBoundingClientRect();

  if (viewportRect.width === 0 || viewportRect.height === 0 || zoom <= 0) {
    return {};
  }

  const portPoints: GraphCanvasPortPointMap = {};
  const portElements = viewport.querySelectorAll<HTMLElement>(
    "[data-slot='workflow-node-port'][data-port-id]",
  );
  if (work) work.portMeasurements += portElements.length;

  portElements.forEach((portElement) => {
    const nodeElement = portElement.closest<HTMLElement>("[data-slot='workflow-builder-node']");
    const dotElement = portElement.querySelector<HTMLElement>(
      "[data-slot='workflow-node-port-dot']",
    );
    const nodeId = nodeElement?.dataset.nodeId;
    const portId = portElement.dataset.portId;
    const direction = portElement.dataset.portDirection as GraphCanvasPortDirection | undefined;

    if (!nodeId || !portId || !dotElement || !isGraphCanvasPortDirection(direction)) {
      return;
    }

    const dotRect = dotElement.getBoundingClientRect();

    if (dotRect.width === 0 || dotRect.height === 0) {
      return;
    }

    portPoints[getGraphCanvasPortPointKey(nodeId, direction, portId)] = {
      x: (dotRect.left + dotRect.width / 2 - viewportRect.left) / zoom,
      y: (dotRect.top + dotRect.height / 2 - viewportRect.top) / zoom,
    };
  });

  return portPoints;
}

function graphCanvasPortPointMapsAreEqual(
  first: GraphCanvasPortPointMap,
  second: GraphCanvasPortPointMap,
) {
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);

  return (
    firstKeys.length === secondKeys.length &&
    firstKeys.every((key) => first[key]?.x === second[key]?.x && first[key]?.y === second[key]?.y)
  );
}

function getGraphCanvasPortPointKey(
  nodeId: string,
  direction: GraphCanvasPortDirection,
  portId: string,
) {
  return getGraphCanvasPortKey(nodeId, direction, portId);
}

function getGraphCanvasPortKey(
  nodeId: string,
  direction: GraphCanvasPortDirection,
  portId: string,
) {
  return `${nodeId}:${direction}:${portId}`;
}

function isGraphCanvasPortDirection(
  direction: string | undefined,
): direction is GraphCanvasPortDirection {
  return direction === "input" || direction === "output";
}

function isGraphCanvasEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const editable = target.closest("input, textarea, select, [contenteditable='true']");
  return editable instanceof HTMLElement;
}

function isGraphCanvasInteractiveTarget(target: EventTarget) {
  return (
    // `Element`, not `HTMLElement`: edge hit paths and rewire handles are SVG elements.
    target instanceof Element &&
    Boolean(
      target.closest(
        [
          "[data-slot='workflow-builder-node']",
          "[data-slot='workflow-builder-edge-hit']",
          "[data-slot='workflow-builder-edge-handle']",
          "[data-slot='workflow-builder-group']",
          "[data-slot='workflow-builder-group-toggle']",
          "[data-slot='workflow-builder-group-menu-trigger']",
          "[data-slot='workflow-node-port']",
          "[data-slot='workflow-node-minimize']",
          "[data-slot='workflow-node-menu-trigger']",
          "[data-slot='workflow-builder-wire-tie']",
          "[data-slot='workflow-builder-wire-tie-remove']",
          "[data-slot='workflow-builder-annotation']",
        ].join(", "),
      ),
    )
  );
}

/**
 * Whether an input event's target is an overlay above the canvas rather than the canvas (#214):
 * content a canvas descendant portals out of `container` (the node and Edge menus, a host popover
 * in a node body), whose React events still bubble through the canvas's handlers, or a popover
 * inside it (a port bundle list). Input there is the overlay's: a press starts no pan, marquee or
 * drag, takes no capture, selects nothing and is no empty-canvas click, and keys there are no
 * canvas shortcuts. Any overlay that portals or uses the `popover` attribute is covered without
 * marking it. An editor drawn in place on the canvas, such as a note's text editor (#218), marks
 * itself with `graphCanvasOverlayAttribute`.
 */
function isGraphCanvasOverlayTarget(target: EventTarget | null, container: Node | null) {
  if (!(target instanceof Node)) {
    return false;
  }
  if (container && !container.contains(target)) {
    return true;
  }
  const element = target instanceof Element ? target : target.parentElement;
  return Boolean(element?.closest(`[popover], [${graphCanvasOverlayAttribute}]`));
}

/**
 * Marks an in-place overlay inside the canvas (#218), such as a note's text editor: input there
 * follows the overlay rule of `isGraphCanvasOverlayTarget`.
 */
const graphCanvasOverlayAttribute = "data-graph-canvas-overlay";

function getWorkflowPointer(event: React.PointerEvent<Element> | React.MouseEvent<Element>) {
  const nativeEvent = event.nativeEvent as (PointerEvent | MouseEvent) & {
    pageX?: number;
    pageY?: number;
    x?: number;
    y?: number;
  };
  const x = [nativeEvent.clientX, nativeEvent.pageX, nativeEvent.x, event.clientX].find(
    (value) => typeof value === "number" && Number.isFinite(value),
  );
  const y = [nativeEvent.clientY, nativeEvent.pageY, nativeEvent.y, event.clientY].find(
    (value) => typeof value === "number" && Number.isFinite(value),
  );

  return {
    x: x ?? 0,
    y: y ?? 0,
  };
}

function getGraphCanvasPointerPoint(
  event: React.PointerEvent<Element> | React.MouseEvent<Element>,
  viewport: HTMLElement | null,
  zoom: number,
) {
  const pointer = getWorkflowPointer(event);
  const viewportRect = viewport?.getBoundingClientRect();

  if (!viewportRect || zoom <= 0) {
    return pointer;
  }

  return {
    x: (pointer.x - viewportRect.left) / zoom,
    y: (pointer.y - viewportRect.top) / zoom,
  };
}

function getGraphCanvasPortElementFromPoint(
  clientX: number,
  clientY: number,
  direction: GraphCanvasPortDirection,
) {
  const elementFromPoint = document.elementFromPoint?.(clientX, clientY);
  const portElement = elementFromPoint?.closest<HTMLElement>(
    `[data-slot='workflow-node-port'][data-port-direction='${direction}'][data-port-id]`,
  );

  return portElement ?? null;
}

/**
 * Where a connection drag was released, for `onConnectionDrop`: a node body, or the empty canvas
 * (edges and group frames included). Null outside `surface`, over the minimap, or over the
 * surface's own scrollbars, where a release is no drop.
 */
function getGraphCanvasConnectionDropTarget(
  element: Element | null | undefined,
  surface: HTMLElement | null,
  clientPoint: GraphCanvasPoint,
): Pick<GraphCanvasConnectionDrop, "target" | "nodeId" | "groupId"> | null {
  if (!element || !surface?.contains(element)) {
    return null;
  }
  if (element.closest("[data-slot='workflow-builder-minimap']")) {
    return null;
  }
  if (element === surface && surface.clientWidth > 0 && surface.clientHeight > 0) {
    const rect = surface.getBoundingClientRect();
    if (
      clientPoint.x - rect.left - surface.clientLeft >= surface.clientWidth ||
      clientPoint.y - rect.top - surface.clientTop >= surface.clientHeight
    ) {
      return null;
    }
  }
  const nodeId = element.closest<HTMLElement>("[data-slot='workflow-builder-node']")?.dataset
    .nodeId;
  if (nodeId) {
    return { target: "node", nodeId };
  }
  const groupId = element.closest<HTMLElement>("[data-slot='workflow-builder-group']")?.dataset
    .groupId;
  return groupId ? { target: "canvas", groupId } : { target: "canvas" };
}

function clampWorkflowValue(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function graphNodeSizeFallback() {
  return {
    width: 248,
    height: 124,
  };
}

export {
  describeGraphCanvasConnectionRejection,
  getGraphCanvasConnectionTargets,
  getGraphCanvasConnectionValidity,
  getGraphCanvasEdgeStatusColor,
  getWorkflowEdgeLine,
  getWorkflowConnectionDragLine,
  getGraphCanvasConnectionPreviewLine,
  getWorkflowEdgeEndpointPoint,
  getGraphNodePortPoint,
  getGraphCanvasPortPointKey,
  getWorkflowBounds,
  getNextGraphCanvasNodeSelection,
  getNextGraphCanvasNodeSelectionByScan,
  getGraphCanvasKeyboardDirection,
  getGraphCanvasKeyboardNudgeDelta,
  nudgeGraphCanvasNodes,
  getGraphCanvasSnappedNodePosition,
  getGraphCanvasSnapQueryBounds,
  graphCanvasSnapDistance,
  orderedGraphCanvasNodeIds,
  getGraphCanvasPortTypeSource,
  measureGraphCanvasPortPoints,
  graphCanvasPortPointMapsAreEqual,
  isGraphCanvasEditableTarget,
  isGraphCanvasInteractiveTarget,
  isGraphCanvasOverlayTarget,
  graphCanvasOverlayAttribute,
  getWorkflowPointer,
  getWorkflowPointDistance,
  getGraphCanvasPointerPoint,
  getGraphCanvasPortElementFromPoint,
  getGraphCanvasConnectionDropTarget,
  clampWorkflowValue,
  graphNodeSizeFallback,
};
export type {
  DragState,
  GraphCanvasConnection,
  GraphCanvasConnectionAttemptInput,
  GraphCanvasConnectionDrag,
  GraphCanvasConnectionDrop,
  GraphCanvasConnectionEndpoint,
  GraphCanvasConnectionGesture,
  GraphCanvasConnectionRejection,
  GraphCanvasConnectionValidity,
  GraphCanvasConnectionValidityInput,
  GraphCanvasDependencyTrace,
  GraphCanvasDisconnectReason,
  GraphCanvasEdge,
  GraphCanvasEdgeDrop,
  GraphCanvasEdgeDropInput,
  GraphCanvasEdgeDropItem,
  GraphCanvasEdgeDropVerdict,
  GraphCanvasEdgeMenuContext,
  GraphCanvasEdgeMenuItem,
  GraphCanvasGroup,
  GraphCanvasGroupMenuContext,
  GraphCanvasGroupMenuItem,
  GraphCanvasGroupTitleContext,
  GraphCanvasKeyboardDirection,
  GraphCanvasNodeFinderOptions,
  GraphCanvasNodeData,
  GraphCanvasPoint,
  GraphCanvasPort,
  GraphCanvasPortDirection,
  GraphCanvasPortPointMap,
  GraphCanvasProps,
  GraphCanvasSelection,
  GraphCanvasViewport,
  MarqueeState,
  PanState,
  PendingConnection,
};
