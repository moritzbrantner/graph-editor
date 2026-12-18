import type { GraphEditorSelectionState } from "../../core";
import type {
  DragState,
  GraphCanvasConnectionDrag,
  GraphCanvasConnectionValidity,
  GraphCanvasEdge,
  GraphCanvasEdgeDropItem,
  GraphCanvasEdgeDropVerdict,
  GraphCanvasNodeData,
  GraphCanvasPoint,
  GraphCanvasViewport,
  MarqueeState,
  PanState,
  PendingConnection,
} from "./index-core";

/**
 * Headless owner of `GraphCanvas`'s fast interaction state.
 *
 * Each domain is an independently versioned slice. A transition replaces only the slices it
 * changes and notifies only the listeners of those domains, so a pointer move during a pan,
 * marquee, or connection drag reaches the one view layer that draws it instead of rerendering the
 * whole canvas. The controller holds no graph semantics: selection normalization, connection
 * validity, and node geometry stay with the document helpers the canvas passes in.
 *
 * - `viewport`: the uncontrolled viewport. `getViewport()` resolves it against controlled props.
 * - `selection`: the uncontrolled selection. `getSelection()` resolves it against controlled props.
 * - `nodeDrag`: the active node or group drag; per-frame positions go to `onNodesChange`.
 * - `connection`: the pending (click) connection and the pointer connection or rewire drag.
 * - `surfaceGesture`: marquee and pan gestures that start on the empty surface.
 * - `pins`: focus, keyboard target, and hover, which keep items rendered while culling.
 * - `wireTie`: the active wire-tie move and the tie-creation stroke (#83). Like every other
 *   gesture they live here, so a tie gesture never runs beside a marquee, pan, or node drag.
 * - `edgeDrop`: the Edge a dragged node or drag-and-drop payload would be inserted into, with the
 *   host's verdict (#200). It is a preview of the node drag or payload drag, never a gesture of
 *   its own: ending, cancelling or escaping that drag clears it.
 * - `annotation`: the note being moved or resized (#218). Like every other gesture it lives here,
 *   so a note gesture never runs beside a marquee, pan, node drag or tie gesture.
 */
export type GraphCanvasInteractionDomain =
  | "viewport"
  | "selection"
  | "nodeDrag"
  | "connection"
  | "surfaceGesture"
  | "pins"
  | "wireTie"
  | "edgeDrop"
  | "annotation";

/** The Edge under a dragged node or payload, and the host's verdict on inserting it there. */
export type GraphCanvasEdgeDropCandidate = {
  edgeId: string;
  item: GraphCanvasEdgeDropItem;
  verdict: GraphCanvasEdgeDropVerdict;
  /** The pointer in graph coordinates. */
  graphPoint: GraphCanvasPoint;
};

/** A wire tie being moved: positions are graph coordinates, the start pointer is screen pixels. */
export type GraphCanvasWireTieDrag = {
  tieId: string;
  startPointer: GraphCanvasPoint;
  origin: GraphCanvasPoint;
  position: GraphCanvasPoint;
  /** True once the pointer passed the drag threshold; a press that never moves is a tap. */
  moved: boolean;
};

/** A note box in graph coordinates. */
export type GraphCanvasAnnotationRect = { x: number; y: number; width: number; height: number };

/**
 * A note being moved (its body is dragged) or resized (its corner handle is dragged): `origin` and
 * `rect` are graph coordinates, the start pointer is screen pixels (#218).
 */
export type GraphCanvasAnnotationDrag = {
  annotationId: string;
  mode: "move" | "resize";
  startPointer: GraphCanvasPoint;
  origin: GraphCanvasAnnotationRect;
  rect: GraphCanvasAnnotationRect;
  /** True once the pointer passed the drag threshold; a press that never moves is a tap. */
  moved: boolean;
};

/** The straight stroke drawn across Edges to tie them, in graph coordinates. */
export type GraphCanvasWireTieStroke = {
  start: GraphCanvasPoint;
  end: GraphCanvasPoint;
};

export type GraphCanvasInteractionState = {
  viewport: GraphCanvasViewport;
  selection: GraphEditorSelectionState;
  nodeDrag: DragState;
  connection: {
    pending: PendingConnection | null;
    drag: GraphCanvasConnectionDrag | null;
  };
  surfaceGesture: {
    marquee: MarqueeState;
    pan: PanState;
  };
  pins: {
    focusedNodeId: string | null;
    keyboardTargetNodeId: string | null;
    hoveredEdgeId: string | null;
    focusedEdgeId: string | null;
  };
  wireTie: {
    drag: GraphCanvasWireTieDrag | null;
    stroke: GraphCanvasWireTieStroke | null;
  };
  edgeDrop: {
    candidate: GraphCanvasEdgeDropCandidate | null;
  };
  annotation: {
    drag: GraphCanvasAnnotationDrag | null;
  };
};

export type GraphCanvasInteractionFrameScheduler = {
  request: (callback: () => void) => unknown;
  cancel: (handle: unknown) => void;
};

export type GraphCanvasInteractionControllerOptions = {
  /** Controlled viewport. When set, it wins over the internal viewport. */
  viewport?: GraphCanvasViewport;
  /** Controlled zoom, used when `viewport` is not controlled. */
  zoom?: number;
  minZoom?: number;
  maxZoom?: number;
  onViewportChange?: (viewport: GraphCanvasViewport) => void;
  onZoomChange?: (zoom: number) => void;
  /** Controlled selection. When set, it wins over the internal selection. */
  selection?: GraphEditorSelectionState;
  /** Document-aware normalization applied to every committed selection. */
  normalizeSelection?: (selection: GraphEditorSelectionState) => GraphEditorSelectionState;
  /** Receives every committed, normalized selection, controlled or not. */
  onSelectionCommit?: (selection: GraphEditorSelectionState) => void;
  onNodesChange?: (nodes: GraphCanvasNodeData[]) => void;
  onNodesChangeEnd?: (nodes: GraphCanvasNodeData[]) => void;
  /** Coalesces drag updates. Defaults to `requestAnimationFrame` when a window exists. */
  frameScheduler?: GraphCanvasInteractionFrameScheduler | null;
};

export type GraphCanvasInteractionControllerInit = {
  defaultViewport?: GraphCanvasViewport;
  defaultZoom?: number;
  defaultSelection?: GraphEditorSelectionState;
};

export type GraphCanvasConnectionDragCandidate = {
  targetNodeId?: string;
  targetPortId?: string;
  targetValid?: boolean;
  targetValidity?: GraphCanvasConnectionValidity;
};

export type GraphCanvasInteractionStats = {
  /** Listener notifications per domain since creation. */
  notifications: Record<GraphCanvasInteractionDomain, number>;
};

export type GraphCanvasInteractionController = ReturnType<
  typeof createGraphCanvasInteractionController
>;

const graphCanvasInteractionDomains: readonly GraphCanvasInteractionDomain[] = [
  "viewport",
  "selection",
  "nodeDrag",
  "connection",
  "surfaceGesture",
  "pins",
  "wireTie",
  "edgeDrop",
  "annotation",
];

const emptySelection: GraphEditorSelectionState = { nodeIds: [], edgeIds: [] };
const graphCanvasConnectionDragThreshold = 4;
/** A press that stays within this many screen pixels of where it started is a click. */
const graphCanvasClickTolerance = 4;

/** Whether a pointer (screen pixels) has left the click tolerance around `from`. */
export const isBeyondClickTolerance = (from: GraphCanvasPoint, to: GraphCanvasPoint) =>
  Math.hypot(to.x - from.x, to.y - from.y) >= graphCanvasClickTolerance;

const isEmptySelection = (selection: GraphEditorSelectionState) =>
  selection.nodeIds.length === 0 &&
  selection.edgeIds.length === 0 &&
  (selection.groupIds?.length ?? 0) === 0;

function defaultFrameScheduler(): GraphCanvasInteractionFrameScheduler | null {
  if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
    return null;
  }
  return {
    request: (callback) => window.requestAnimationFrame(callback),
    cancel: (handle) => window.cancelAnimationFrame(handle as number),
  };
}

export function createGraphCanvasInteractionController(
  init: GraphCanvasInteractionControllerInit = {},
  initialOptions: GraphCanvasInteractionControllerOptions = {},
) {
  const defaultZoom = init.defaultZoom ?? 1;
  let options = initialOptions;
  let state: GraphCanvasInteractionState = {
    viewport: init.defaultViewport ?? { x: 0, y: 0, zoom: defaultZoom },
    selection: init.defaultSelection ?? emptySelection,
    nodeDrag: null,
    connection: { pending: null, drag: null },
    surfaceGesture: { marquee: null, pan: null },
    pins: {
      focusedNodeId: null,
      keyboardTargetNodeId: null,
      hoveredEdgeId: null,
      focusedEdgeId: null,
    },
    wireTie: { drag: null, stroke: null },
    edgeDrop: { candidate: null },
    annotation: { drag: null },
  };
  const listeners = new Map<GraphCanvasInteractionDomain, Set<() => void>>(
    graphCanvasInteractionDomains.map((domain) => [domain, new Set()]),
  );
  const notifications = Object.fromEntries(
    graphCanvasInteractionDomains.map((domain) => [domain, 0]),
  ) as Record<GraphCanvasInteractionDomain, number>;
  let resolvedViewport: {
    internal: GraphCanvasViewport;
    controlled: GraphCanvasViewport | undefined;
    zoom: number | undefined;
    value: GraphCanvasViewport;
  } | null = null;
  let pendingDragNodes: GraphCanvasNodeData[] | null = null;
  // Gesture bookkeeping that never renders, so it stays out of the notifying slices.
  /** Set by the first pointer event: from then on mouse events are compatibility duplicates. */
  let pointerInputSeen = false;
  /** Whether the active node drag has left the click tolerance. */
  let nodeDragMoved = false;
  /** A press on the empty surface (screen pixels); a release that never moved is a click. */
  let surfacePress: { start: GraphCanvasPoint; moved: boolean } | null = null;
  /** Escape during a node drag: the rest of that drag is an ordinary move, never an insertion. */
  let edgeDropDisarmed = false;
  let dragFrame: { handle: unknown; scheduler: GraphCanvasInteractionFrameScheduler } | null = null;

  const getScheduler = () =>
    options.frameScheduler === undefined ? defaultFrameScheduler() : options.frameScheduler;

  /** Replaces changed slices and notifies only their domains. */
  const update = (patch: Partial<GraphCanvasInteractionState>) => {
    const changed: GraphCanvasInteractionDomain[] = [];
    for (const domain of graphCanvasInteractionDomains) {
      if (domain in patch && patch[domain] !== state[domain]) {
        changed.push(domain);
      }
    }
    if (changed.length === 0) {
      return;
    }
    state = { ...state, ...patch };
    for (const domain of changed) {
      notifications[domain] += 1;
      for (const listener of listeners.get(domain)!) {
        listener();
      }
    }
  };

  const clampZoom = (zoom: number) =>
    Math.min(Math.max(zoom, options.minZoom ?? 0.5), options.maxZoom ?? 1.75);

  const cancelDragFrame = () => {
    if (dragFrame) {
      dragFrame.scheduler.cancel(dragFrame.handle);
      dragFrame = null;
    }
  };

  const controller = {
    getState: () => state,
    subscribe(
      domains: GraphCanvasInteractionDomain | readonly GraphCanvasInteractionDomain[],
      listener: () => void,
    ) {
      const subscribed = typeof domains === "string" ? [domains] : domains;
      for (const domain of subscribed) {
        listeners.get(domain)!.add(listener);
      }
      return () => {
        for (const domain of subscribed) {
          listeners.get(domain)!.delete(listener);
        }
      };
    },
    /** Latest props; assigning never notifies, so it is safe during render. */
    setOptions(nextOptions: GraphCanvasInteractionControllerOptions) {
      options = nextOptions;
    },
    getStats: (): GraphCanvasInteractionStats => ({ notifications: { ...notifications } }),

    // Input ------------------------------------------------------------------------------------

    /**
     * Gates every press, move, and release handler so each physical gesture has one owner.
     * Browsers follow pointer events with compatibility mouse events for the same press; handling
     * both ran every press twice, so a toggle undid itself (#176). The first pointer event marks
     * the canvas pointer-driven and later mouse events are refused. Without pointer events, mouse
     * events stay the input.
     *
     * Only the first finger drives gestures (#179): a further touch (`isPrimary: false`) never
     * starts, moves, or ends the first finger's pan or drag.
     */
    acceptsInput(eventType: string, pointer?: { pointerType?: string; isPrimary?: boolean }) {
      if (eventType.startsWith("pointer")) {
        pointerInputSeen = true;
        return !(pointer?.pointerType === "touch" && pointer.isPrimary === false);
      }
      return !pointerInputSeen;
    },

    // Viewport ---------------------------------------------------------------------------------

    /** Controlled viewport, else the internal one with a controlled zoom applied. Stable identity. */
    getViewport(): GraphCanvasViewport {
      const internal = state.viewport;
      if (
        resolvedViewport &&
        resolvedViewport.internal === internal &&
        resolvedViewport.controlled === options.viewport &&
        resolvedViewport.zoom === options.zoom
      ) {
        return resolvedViewport.value;
      }
      const value =
        options.viewport ??
        (options.zoom === undefined || options.zoom === internal.zoom
          ? internal
          : { ...internal, zoom: options.zoom });
      resolvedViewport = { internal, controlled: options.viewport, zoom: options.zoom, value };
      return value;
    },
    /** The one viewport transition: clamps zoom, stores it, and reports it. */
    commitViewport(nextViewport: GraphCanvasViewport) {
      const safeViewport = { ...nextViewport, zoom: clampZoom(nextViewport.zoom) };
      const current = state.viewport;
      if (
        current.x !== safeViewport.x ||
        current.y !== safeViewport.y ||
        current.zoom !== safeViewport.zoom
      ) {
        update({ viewport: safeViewport });
      }
      options.onZoomChange?.(safeViewport.zoom);
      options.onViewportChange?.(safeViewport);
      return safeViewport;
    },
    setZoom(zoom: number) {
      return controller.commitViewport({ ...controller.getViewport(), zoom: clampZoom(zoom) });
    },
    /** Zooms by `factor` keeping `point` (surface pixels) fixed on screen. */
    zoomAt(point: GraphCanvasPoint, factor: number) {
      const viewport = controller.getViewport();
      const nextZoom = clampZoom(viewport.zoom * factor);
      const canvasPoint = {
        x: (point.x - viewport.x) / viewport.zoom,
        y: (point.y - viewport.y) / viewport.zoom,
      };
      return controller.commitViewport({
        x: Math.round(point.x - canvasPoint.x * nextZoom),
        y: Math.round(point.y - canvasPoint.y * nextZoom),
        zoom: nextZoom,
      });
    },

    /** Pans by `delta` (screen pixels); a zero delta commits nothing. */
    panBy(delta: GraphCanvasPoint) {
      const viewport = controller.getViewport();
      const x = Math.round(viewport.x + delta.x);
      const y = Math.round(viewport.y + delta.y);
      if (x === viewport.x && y === viewport.y) {
        return viewport;
      }
      return controller.commitViewport({ ...viewport, x, y });
    },

    // Surface gestures -------------------------------------------------------------------------

    /**
     * Records a press on the empty surface that starts no pan or marquee (a read-only canvas), so
     * its release can still be a click that clears the selection.
     */
    beginSurfacePress(pointer: GraphCanvasPoint) {
      surfacePress = { start: pointer, moved: false };
    },
    beginPan(pointer: GraphCanvasPoint) {
      surfacePress = { start: pointer, moved: false };
      update({
        surfaceGesture: {
          marquee: null,
          pan: { startX: pointer.x, startY: pointer.y, viewport: controller.getViewport() },
        },
      });
    },
    /** Moves an active pan; returns false when no pan is active. */
    updatePan(pointer: GraphCanvasPoint) {
      const pan = state.surfaceGesture.pan;
      if (!pan) {
        return false;
      }
      if (surfacePress && !surfacePress.moved) {
        surfacePress.moved = isBeyondClickTolerance(surfacePress.start, pointer);
      }
      controller.commitViewport({
        ...pan.viewport,
        x: Math.round(pan.viewport.x + pointer.x - pan.startX),
        y: Math.round(pan.viewport.y + pointer.y - pan.startY),
      });
      return true;
    },
    beginMarquee(marquee: NonNullable<MarqueeState>) {
      surfacePress = null;
      update({ surfaceGesture: { marquee, pan: null } });
    },
    /** Moves an active marquee; returns false when no marquee is active. */
    updateMarquee(pointerPoint: GraphCanvasPoint) {
      const { marquee } = state.surfaceGesture;
      if (!marquee) {
        return false;
      }
      if (marquee.pointerPoint.x !== pointerPoint.x || marquee.pointerPoint.y !== pointerPoint.y) {
        update({
          surfaceGesture: { ...state.surfaceGesture, marquee: { ...marquee, pointerPoint } },
        });
      }
      return true;
    },
    /**
     * Ends any surface gesture and returns the marquee that was active, if any. `release` is the
     * pointer (screen pixels) of a release on the surface: a press that never left the click
     * tolerance is an empty-canvas click and clears the selection (#177). A pan that moved, a
     * marquee, and a gesture that ends without a release (leave, cancel) keep it.
     */
    endSurfaceGesture(release?: GraphCanvasPoint): MarqueeState {
      const { marquee, pan } = state.surfaceGesture;
      const press = surfacePress;
      surfacePress = null;
      if (marquee || pan) {
        update({ surfaceGesture: { marquee: null, pan: null } });
      }
      if (
        release &&
        press &&
        !press.moved &&
        !isBeyondClickTolerance(press.start, release) &&
        !isEmptySelection(controller.getSelection())
      ) {
        controller.commitSelection(emptySelection);
      }
      return marquee;
    },

    // Selection --------------------------------------------------------------------------------

    getSelection: (): GraphEditorSelectionState => options.selection ?? state.selection,
    /**
     * The one selection transition for controlled and uncontrolled canvases: normalizes against
     * the document, stores it, and reports it.
     */
    commitSelection(selection: GraphEditorSelectionState) {
      const normalized = options.normalizeSelection?.(selection) ?? selection;
      update({ selection: normalized });
      options.onSelectionCommit?.(normalized);
      return normalized;
    },

    // Node drag --------------------------------------------------------------------------------

    beginNodeDrag(drag: NonNullable<DragState>) {
      nodeDragMoved = false;
      edgeDropDisarmed = false;
      update({ nodeDrag: drag });
    },
    /**
     * Records the pointer (screen pixels) of an active node drag and returns whether the drag has
     * left the click tolerance. A drag that never does ends as a click.
     */
    trackNodeDragPointer(pointer: GraphCanvasPoint) {
      const drag = state.nodeDrag;
      if (drag && !nodeDragMoved) {
        nodeDragMoved = isBeyondClickTolerance({ x: drag.startX, y: drag.startY }, pointer);
      }
      return nodeDragMoved;
    },
    /** Reports dragged positions, coalesced to one `onNodesChange` per frame unless `immediate`. */
    scheduleNodesChange(nextNodes: GraphCanvasNodeData[], immediate = false) {
      const scheduler = getScheduler();
      if (immediate || !scheduler) {
        pendingDragNodes = immediate ? null : nextNodes;
        cancelDragFrame();
        options.onNodesChange?.(nextNodes);
        return;
      }
      pendingDragNodes = nextNodes;
      if (dragFrame) {
        return;
      }
      dragFrame = {
        scheduler,
        handle: scheduler.request(() => {
          dragFrame = null;
          const pending = pendingDragNodes;
          pendingDragNodes = null;
          if (pending) {
            options.onNodesChange?.(pending);
          }
        }),
      };
    },
    /** The latest dragged nodes, including a frame not yet reported, or `fallbackNodes`. */
    getNodeDragNodes(fallbackNodes: GraphCanvasNodeData[]) {
      return pendingDragNodes ?? fallbackNodes;
    },
    /**
     * Ends an active drag, reporting the latest dragged nodes (or `fallbackNodes`) unless `report`
     * is false: a host that took the drop commits them itself (#200). A drag that ends in a
     * `released` pointer without leaving the click tolerance was a click and commits the drag's
     * `clickSelection`; a drag ended by leave or cancel never does. Its Edge drop preview ends
     * with it.
     */
    endNodeDrag(fallbackNodes: GraphCanvasNodeData[], released = false, report = true) {
      const drag = state.nodeDrag;
      if (!drag) {
        return false;
      }
      const nextNodes = pendingDragNodes ?? fallbackNodes;
      pendingDragNodes = null;
      if (report) {
        options.onNodesChangeEnd?.(nextNodes);
      }
      edgeDropDisarmed = false;
      update({
        nodeDrag: null,
        edgeDrop: state.edgeDrop.candidate ? { candidate: null } : state.edgeDrop,
      });
      if (released && drag.clickSelection && !nodeDragMoved) {
        controller.commitSelection(drag.clickSelection);
      }
      nodeDragMoved = false;
      return true;
    },

    // Connections ------------------------------------------------------------------------------

    setPendingConnection(pending: PendingConnection | null) {
      update({ connection: { pending, drag: null } });
    },
    beginConnectionDrag(drag: GraphCanvasConnectionDrag, pending: PendingConnection | null = null) {
      update({ connection: { pending, drag } });
    },
    /**
     * Moves an active connection drag. A new connection that crosses the drag threshold reports
     * `onStarted` exactly once. Returns false when no drag is active.
     */
    updateConnectionDrag(
      pointerPoint: GraphCanvasPoint,
      candidate: GraphCanvasConnectionDragCandidate,
      onStarted?: (connection: PendingConnection) => void,
    ) {
      const drag = state.connection.drag;
      if (!drag) {
        return false;
      }
      if (drag.type === "new" && !drag.started) {
        const distance = Math.hypot(
          pointerPoint.x - drag.startPoint.x,
          pointerPoint.y - drag.startPoint.y,
        );
        const started = distance >= graphCanvasConnectionDragThreshold;
        update({
          connection: {
            ...state.connection,
            drag: { ...drag, ...candidate, pointerPoint, started },
          },
        });
        if (started) {
          onStarted?.({ sourceNodeId: drag.sourceNodeId, sourcePortId: drag.sourcePortId });
        }
        return true;
      }
      update({
        connection: { ...state.connection, drag: { ...drag, ...candidate, pointerPoint } },
      });
      return true;
    },
    /**
     * Drops an active connection or rewire drag without completing it (a cancelled pointer, #178)
     * and returns it, so the caller can report a cancelled new connection. A rewired edge stays
     * as it was: only a release on the empty canvas detaches it.
     */
    cancelConnectionDrag(): GraphCanvasConnectionDrag | null {
      const drag = state.connection.drag;
      if (drag) {
        update({ connection: { pending: null, drag: null } });
      }
      return drag;
    },
    clearConnection() {
      const { pending, drag } = state.connection;
      if (pending || drag) {
        update({ connection: { pending: null, drag: null } });
      }
    },

    // Pins -------------------------------------------------------------------------------------

    setFocusedNode(nodeId: string | null) {
      if (state.pins.focusedNodeId !== nodeId) {
        update({ pins: { ...state.pins, focusedNodeId: nodeId } });
      }
    },
    setKeyboardTarget(nodeId: string | null) {
      if (state.pins.keyboardTargetNodeId !== nodeId) {
        update({ pins: { ...state.pins, keyboardTargetNodeId: nodeId } });
      }
    },
    setHoveredEdge(edgeId: string) {
      if (state.pins.hoveredEdgeId !== edgeId) {
        update({ pins: { ...state.pins, hoveredEdgeId: edgeId } });
      }
    },
    /** Clears the hover only when `edgeId` still owns it. */
    clearHoveredEdge(edgeId: string) {
      if (state.pins.hoveredEdgeId === edgeId) {
        update({ pins: { ...state.pins, hoveredEdgeId: null } });
      }
    },
    setFocusedEdge(edgeId: string) {
      if (state.pins.focusedEdgeId !== edgeId) {
        update({ pins: { ...state.pins, focusedEdgeId: edgeId } });
      }
    },
    /** Clears the edge focus only when `edgeId` still owns it. */
    clearFocusedEdge(edgeId: string) {
      if (state.pins.focusedEdgeId === edgeId) {
        update({ pins: { ...state.pins, focusedEdgeId: null } });
      }
    },

    // Wire ties --------------------------------------------------------------------------------

    /** Starts moving a tie from `origin` (graph coordinates) with the pointer at `startPointer`. */
    beginWireTieDrag(tieId: string, startPointer: GraphCanvasPoint, origin: GraphCanvasPoint) {
      update({
        wireTie: {
          stroke: null,
          drag: { tieId, startPointer, origin, position: origin, moved: false },
        },
      });
    },
    /**
     * Moves an active tie drag to follow `pointer` (screen pixels) at `zoom`. The position stays in
     * whole graph units. Returns false when no tie drag is active.
     */
    updateWireTieDrag(pointer: GraphCanvasPoint, zoom: number, threshold = 3) {
      const drag = state.wireTie.drag;
      if (!drag) {
        return false;
      }
      const dx = pointer.x - drag.startPointer.x;
      const dy = pointer.y - drag.startPointer.y;
      const moved = drag.moved || Math.hypot(dx, dy) >= threshold;
      const position = moved
        ? {
            x: Math.round(drag.origin.x + dx / (zoom > 0 ? zoom : 1)),
            y: Math.round(drag.origin.y + dy / (zoom > 0 ? zoom : 1)),
          }
        : drag.origin;
      if (
        moved !== drag.moved ||
        position.x !== drag.position.x ||
        position.y !== drag.position.y
      ) {
        update({ wireTie: { ...state.wireTie, drag: { ...drag, moved, position } } });
      }
      return true;
    },
    /** Ends an active tie drag and returns it, so the caller commits one move. */
    endWireTieDrag(): GraphCanvasWireTieDrag | null {
      const drag = state.wireTie.drag;
      if (drag) {
        update({ wireTie: { ...state.wireTie, drag: null } });
      }
      return drag;
    },
    /** Starts a tie stroke; it replaces any surface gesture, so only one gesture owns the press. */
    beginWireTieStroke(point: GraphCanvasPoint) {
      surfacePress = null;
      update({
        surfaceGesture:
          state.surfaceGesture.marquee || state.surfaceGesture.pan
            ? { marquee: null, pan: null }
            : state.surfaceGesture,
        wireTie: { drag: null, stroke: { start: point, end: point } },
      });
    },
    /** Extends an active tie stroke; returns false when none is active. */
    updateWireTieStroke(point: GraphCanvasPoint) {
      const stroke = state.wireTie.stroke;
      if (!stroke) {
        return false;
      }
      if (stroke.end.x !== point.x || stroke.end.y !== point.y) {
        update({ wireTie: { ...state.wireTie, stroke: { ...stroke, end: point } } });
      }
      return true;
    },
    /** Ends an active tie stroke and returns it. */
    endWireTieStroke(): GraphCanvasWireTieStroke | null {
      const stroke = state.wireTie.stroke;
      if (stroke) {
        update({ wireTie: { ...state.wireTie, stroke: null } });
      }
      return stroke;
    },

    // Notes ------------------------------------------------------------------------------------

    /**
     * Starts moving or resizing a note from `origin` (graph coordinates) with the pointer at
     * `startPointer`. It replaces any surface gesture, so only one gesture owns the press.
     */
    beginAnnotationDrag(
      annotationId: string,
      mode: GraphCanvasAnnotationDrag["mode"],
      startPointer: GraphCanvasPoint,
      origin: GraphCanvasAnnotationRect,
    ) {
      surfacePress = null;
      update({
        surfaceGesture:
          state.surfaceGesture.marquee || state.surfaceGesture.pan
            ? { marquee: null, pan: null }
            : state.surfaceGesture,
        annotation: {
          drag: { annotationId, mode, startPointer, origin, rect: origin, moved: false },
        },
      });
    },
    /**
     * Follows `pointer` (screen pixels) at `zoom` in whole graph units: a move shifts the box, a
     * resize grows or shrinks it from its bottom-right corner, never below `minSize`. Returns false
     * when no note drag is active.
     */
    updateAnnotationDrag(
      pointer: GraphCanvasPoint,
      zoom: number,
      options: { threshold?: number; minSize?: { width: number; height: number } } = {},
    ) {
      const drag = state.annotation.drag;
      if (!drag) {
        return false;
      }
      const dx = pointer.x - drag.startPointer.x;
      const dy = pointer.y - drag.startPointer.y;
      const moved = drag.moved || Math.hypot(dx, dy) >= (options.threshold ?? 3);
      const scale = zoom > 0 ? zoom : 1;
      const { origin } = drag;
      const rect = !moved
        ? origin
        : drag.mode === "move"
          ? {
              ...origin,
              x: Math.round(origin.x + dx / scale),
              y: Math.round(origin.y + dy / scale),
            }
          : {
              ...origin,
              width: Math.max(options.minSize?.width ?? 1, Math.round(origin.width + dx / scale)),
              height: Math.max(
                options.minSize?.height ?? 1,
                Math.round(origin.height + dy / scale),
              ),
            };
      if (
        moved !== drag.moved ||
        rect.x !== drag.rect.x ||
        rect.y !== drag.rect.y ||
        rect.width !== drag.rect.width ||
        rect.height !== drag.rect.height
      ) {
        update({ annotation: { drag: { ...drag, moved, rect } } });
      }
      return true;
    },
    /** Ends an active note drag and returns it, so the caller commits one move or resize. */
    endAnnotationDrag(): GraphCanvasAnnotationDrag | null {
      const drag = state.annotation.drag;
      if (drag) {
        update({ annotation: { drag: null } });
      }
      return drag;
    },

    // Edge drop preview -------------------------------------------------------------------------

    /**
     * Shows (or with null, clears) the Edge a dragged node or payload would be inserted into.
     * Returns false when the preview is disarmed: Escape keeps the rest of a node drag an
     * ordinary move.
     */
    setEdgeDropCandidate(candidate: GraphCanvasEdgeDropCandidate | null) {
      if (candidate && edgeDropDisarmed) {
        return false;
      }
      const current = state.edgeDrop.candidate;
      if (
        current === candidate ||
        (current &&
          candidate &&
          current.edgeId === candidate.edgeId &&
          graphCanvasEdgeDropItemsEqual(current.item, candidate.item) &&
          current.verdict === candidate.verdict &&
          current.graphPoint.x === candidate.graphPoint.x &&
          current.graphPoint.y === candidate.graphPoint.y)
      ) {
        return true;
      }
      update({ edgeDrop: { candidate } });
      return true;
    },
    isEdgeDropDisarmed: () => edgeDropDisarmed,

    /** Escape: drops every transient gesture and the keyboard target. */
    cancelGestures() {
      surfacePress = null;
      // A node drag survives Escape, but it no longer inserts into an Edge.
      edgeDropDisarmed = state.nodeDrag !== null;
      update({
        edgeDrop: state.edgeDrop.candidate ? { candidate: null } : state.edgeDrop,
        connection:
          state.connection.pending || state.connection.drag
            ? { pending: null, drag: null }
            : state.connection,
        surfaceGesture:
          state.surfaceGesture.marquee || state.surfaceGesture.pan
            ? { marquee: null, pan: null }
            : state.surfaceGesture,
        pins:
          state.pins.keyboardTargetNodeId === null
            ? state.pins
            : { ...state.pins, keyboardTargetNodeId: null },
        // A tie move or stroke in progress is a preview: cancelling restores the committed tie.
        wireTie:
          state.wireTie.drag || state.wireTie.stroke ? { drag: null, stroke: null } : state.wireTie,
        // So is a note move or resize: cancelling keeps the committed note.
        annotation: state.annotation.drag ? { drag: null } : state.annotation,
      });
    },

    /** Drops a scheduled drag frame; call when the owning canvas unmounts. */
    dispose() {
      pendingDragNodes = null;
      cancelDragFrame();
    },
  };

  return controller;
}

/** Whether two Edge drop items are the same dragged node, or the same payload. */
export function graphCanvasEdgeDropItemsEqual(
  left: GraphCanvasEdgeDropItem,
  right: GraphCanvasEdgeDropItem,
) {
  if (left.type === "node") {
    return right.type === "node" && left.nodeId === right.nodeId;
  }
  return right.type === "external" && left.dataTransfer === right.dataTransfer;
}

/** Node ids that interaction state keeps rendered while the canvas culls. */
export function getGraphCanvasInteractionPinnedNodeIds({
  nodeDrag,
  focusedNodeId,
  keyboardTargetNodeId,
  pending,
  drag,
}: {
  nodeDrag: DragState;
  focusedNodeId: string | null;
  keyboardTargetNodeId: string | null;
  pending: PendingConnection | null;
  drag: GraphCanvasConnectionDragStructure | null;
}) {
  const ids: string[] = [];
  if (focusedNodeId) ids.push(focusedNodeId);
  if (keyboardTargetNodeId) ids.push(keyboardTargetNodeId);
  if (nodeDrag) ids.push(...nodeDrag.nodeIds);
  if (pending) ids.push(pending.sourceNodeId);
  if (drag) {
    if (drag.type === "new") {
      ids.push(drag.sourceNodeId);
    } else {
      ids.push(drag.edge.sourceNodeId, drag.edge.targetNodeId);
    }
    if (drag.targetNodeId) ids.push(drag.targetNodeId);
  }
  return ids;
}

/** Edge ids that selection and interaction state keep rendered while the canvas culls. */
export function getGraphCanvasInteractionPinnedEdgeIds(
  selectedEdgeIds: readonly string[],
  hoveredEdgeId: string | null,
  drag: GraphCanvasConnectionDragStructure | null,
  /** Further pinned edges: the focused edge and the members of a tie being moved. */
  extraEdgeIds: readonly string[] = [],
) {
  const ids = [...selectedEdgeIds];
  if (hoveredEdgeId) ids.push(hoveredEdgeId);
  if (drag && drag.type !== "new") ids.push(drag.edge.id);
  ids.push(...extraEdgeIds);
  return ids;
}

/**
 * The part of a connection drag that changes what the canvas renders (pins, connectable inputs,
 * port measurement). Pointer position and target validity only change the preview path.
 */
export type GraphCanvasConnectionDragStructure =
  | {
      type: "new";
      sourceNodeId: string;
      sourcePortId: string;
      started: boolean;
      targetNodeId?: string;
    }
  | {
      type: "rewire-source" | "rewire-target";
      edge: GraphCanvasEdge;
      targetNodeId?: string;
    };

export function getGraphCanvasConnectionDragStructure(
  drag: GraphCanvasConnectionDrag | null,
): GraphCanvasConnectionDragStructure | null {
  if (!drag) {
    return null;
  }
  return drag.type === "new"
    ? {
        type: "new",
        sourceNodeId: drag.sourceNodeId,
        sourcePortId: drag.sourcePortId,
        started: drag.started,
        targetNodeId: drag.targetNodeId,
      }
    : { type: drag.type, edge: drag.edge, targetNodeId: drag.targetNodeId };
}

export function graphCanvasConnectionDragStructuresEqual(
  left: GraphCanvasConnectionDragStructure | null,
  right: GraphCanvasConnectionDragStructure | null,
) {
  if (left === right) return true;
  if (!left || !right || left.type !== right.type || left.targetNodeId !== right.targetNodeId) {
    return false;
  }
  if (left.type === "new" && right.type === "new") {
    return (
      left.sourceNodeId === right.sourceNodeId &&
      left.sourcePortId === right.sourcePortId &&
      left.started === right.started
    );
  }
  return left.type !== "new" && right.type !== "new" && left.edge === right.edge;
}
