"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import {
  clearGraphEditorSelection,
  createGraphEditorDocumentContext,
  createGraphEditorNodeSearch,
  describeGraphEditorDependencyTrace,
  traceGraphEditorDependencies,
  type GraphEditorDependencyDirection,
  type GraphEditorDocument,
  type GraphEditorNodeSearchResult,
  type GraphEditorNodeSearchResults,
  foldGraphEditorSelectionIntoCollapsedGroups,
  getGraphEditorGroupBounds,
  getGraphEditorSelectionFromSpatialIndex,
  normalizeGraphEditorBounds,
  queryGraphEditorNodesNearBounds,
  normalizeGraphEditorSelection,
  replaceGraphEditorSelection,
  updateGraphEditorSelection,
  type GraphEditorGroupCollapseProjection,
  type GraphEditorSelectionItem,
  type GraphEditorSelectionMode,
  type GraphEditorSelectionState,
  applyGraphEditorAnnotationChange,
  createGraphEditorAnnotation,
  getGraphEditorAnnotationBounds,
  getGraphEditorAnnotationTitle,
  graphEditorAnnotationMinSize,
  type GraphEditorAnnotation,
  type GraphEditorAnnotationChange,
  type GraphEditorAnnotationTarget,
  type GraphEditorBounds,
  applyGraphEditorWireTieChange,
  createGraphEditorWireTieId,
  type GraphEditorWireTie,
  type GraphEditorWireTieChange,
} from "../../../core";
import {
  getGraphConnectionDragHoverTarget,
  moveGraphConnectionDragHover,
} from "../../connection-drag-hover";
import {
  getGraphNodeSize,
  isGraphNodeContentTarget,
  isGraphNodeDragTarget,
  type GraphNodeConnectionTargets,
} from "../../nodes";
import {
  getGraphCanvasAnnotationAttachCandidates,
  getGraphCanvasRenderedAnnotations,
  graphCanvasAnnotationDragThreshold,
  isGraphCanvasAnnotationHidden,
} from "../annotations";
import {
  findGraphCanvasEdgeNearPoint,
  getGraphCanvasEdgeAnchorPoint,
  getGraphCanvasEdgeDropQueryBounds,
  getGraphCanvasEdgeDropTolerance,
  type GraphCanvasEdgeHitCandidate,
} from "../edge-drop";
import {
  useGraphCanvasCollapseMembership,
  useGraphCanvasCollapseProjection,
} from "../group-collapse";
import {
  describeGraphCanvasConnectionRejection,
  getGraphCanvasConnectionTargets,
  getGraphCanvasConnectionValidity,
  type GraphCanvasConnectionGesture,
} from "../connections";
import { getGraphCanvasEdgeStatusColor } from "../edge-presentation";
import {
  getGraphCanvasConnectionDropTarget,
  getGraphCanvasPointerPoint,
  getGraphCanvasPortElementFromPoint,
  getWorkflowPointer,
  isGraphCanvasEditableTarget,
  isGraphCanvasInteractiveTarget,
  isGraphCanvasOverlayTarget,
} from "../input-targets";
import {
  getGraphCanvasKeyboardDirection,
  getGraphCanvasKeyboardNudgeDelta,
  getNextGraphCanvasNodeSelection,
  nudgeGraphCanvasNodes,
} from "../keyboard";
import {
  getGraphCanvasSnappedNodePosition,
  getGraphCanvasSnapQueryBounds,
  graphCanvasSnapDistance,
  orderedGraphCanvasNodeIds,
} from "../node-drag";
import {
  getWorkflowEdgeEndpointPoint,
  getWorkflowEdgeLine,
  graphCanvasPortPointMapsAreEqual,
  graphNodeSizeFallback,
  measureGraphCanvasPortPoints,
} from "../port-geometry";
import type {
  GraphCanvasConnection,
  GraphCanvasConnectionAttemptInput,
  GraphCanvasConnectionDrag,
  GraphCanvasConnectionDrop,
  GraphCanvasConnectionRejection,
  GraphCanvasDependencyTrace,
  GraphCanvasDisconnectReason,
  GraphCanvasEdge,
  GraphCanvasEdgeDrop,
  GraphCanvasEdgeDropItem,
  GraphCanvasEdgeDropVerdict,
  GraphCanvasEdgeMenuContext,
  GraphCanvasGroupMenuContext,
  GraphCanvasGroup,
  GraphCanvasNodeData,
  GraphCanvasPoint,
  GraphCanvasKeyboardDirection,
  GraphCanvasPortDirection,
  GraphCanvasPortPointMap,
  GraphCanvasProps,
  GraphCanvasSelection,
  MarqueeState,
} from "../types";
import {
  createGraphCanvasInteractionController,
  getGraphCanvasConnectionDragStructure,
  getGraphCanvasInteractionPinnedEdgeIds,
  getGraphCanvasInteractionPinnedNodeIds,
  graphCanvasConnectionDragStructuresEqual,
  isBeyondClickTolerance,
  type GraphCanvasEdgeDropCandidate,
} from "../interaction-controller";
import { isGraphCanvasChromeTarget, resolveGraphCanvasNodeFinder } from "../node-finder";
import {
  boundsIntersect,
  createGraphCanvasEdgeIndexTracker,
  createGraphCanvasNodeIndexTracker,
  getGraphCanvasVisibleGraphBounds,
  planGraphCanvasEdgeRender,
  planGraphCanvasNodeRender,
  resolveGraphCanvasVirtualization,
  shouldGraphCanvasCullNodes,
} from "../render-plan";
import {
  getGraphCanvasDetailLevel,
  getGraphCanvasNodeDetailLevel,
  resolveGraphCanvasSemanticZoom,
  type GraphCanvasDetailLevel,
} from "../semantic-zoom";
import {
  getGraphCanvasModifierState,
  getGraphCanvasWheelDelta,
  getGraphCanvasWheelPan,
  getGraphCanvasWheelZoomFactor,
  graphCanvasDefaultSurfaceGestures,
  resolveGraphCanvasSurfaceDragAction,
  resolveGraphCanvasWheelAction,
} from "../surface-gestures";
import {
  getGraphCanvasBoundsUnion,
  getGraphCanvasViewportForBounds,
  isGraphCanvasBoundsInView,
  type GraphCanvasViewportArea,
  type GraphCanvasViewportControl,
} from "../viewport";
import {
  getGraphCanvasCubicsPath,
  getGraphCanvasEdgeCubics,
  getGraphCanvasRoutedEdgeCurveBounds,
  getGraphCanvasWireTieBounds,
  getGraphCanvasWireTieRoutes,
  graphCanvasWireTieDragThreshold,
  planGraphCanvasWireTieFromStroke,
  type GraphCanvasCubic,
  type GraphCanvasWireTieRoute,
} from "../wire-ties";
import { GraphCanvasAnnotationLayer } from "./GraphCanvasAnnotations";
import { GraphCanvasContextMenu, type GraphCanvasContextMenuState } from "./GraphCanvasContextMenu";
import { GraphCanvasDependencyTraceBar } from "./GraphCanvasDependencyTraceBar";
import {
  GraphCanvasEdgeDropHint,
  GraphCanvasEdgeDropPreview,
  GraphCanvasEdgeDropStatus,
} from "./GraphCanvasEdgeDrop";
import { GraphCanvasEdgeHandle } from "./GraphCanvasEdgeHandle";
import { GraphCanvasGroupFrame } from "./GraphCanvasGroupFrame";
import {
  GraphCanvasConnectionPreview,
  GraphCanvasConnectionRejectionHint,
  GraphCanvasGridSync,
  GraphCanvasMarqueeOverlay,
  GraphCanvasViewportLayer,
  graphCanvasGridClassName,
  useGraphCanvasInteractionSelector,
} from "./GraphCanvasInteractionLayers";
import { GraphCanvasMiniMap } from "./GraphCanvasMiniMap";
import { GraphCanvasNode } from "./GraphCanvasNode";
import { GraphCanvasNodeFinder } from "./GraphCanvasNodeFinder";
import { GraphCanvasToolbar } from "./GraphCanvasToolbar";
import {
  GraphCanvasWireTieHandle,
  GraphCanvasWireTieReveal,
  GraphCanvasWireTieStrokePreview,
} from "./GraphCanvasWireTies";

const noGroupBounds: ReturnType<typeof getGraphEditorGroupBounds> = [];
const noWireTies: GraphEditorWireTie[] = [];
const noAnnotations: GraphEditorAnnotation[] = [];
const noEdgeIds: readonly string[] = [];
const noNodeSearchResults: GraphEditorNodeSearchResults = { results: [], total: 0, candidates: 0 };
/** A dragged node over an Edge when the host gives no `getNodeDropOnEdge`. */
const graphCanvasValidEdgeDropVerdict: GraphCanvasEdgeDropVerdict = { valid: true };
/** A touch press held this long on an Edge (#200) or a group frame (#221) opens its menu. */
const graphCanvasMenuLongPressDelay = 500;
/** Screen pixels kept free around a node the finder brings into view (#161). */
const graphCanvasFocusPadding = 32;

type GraphCanvasEdgeGeometry = {
  line: { path: string };
  sourcePoint: GraphCanvasPoint;
  targetPoint: GraphCanvasPoint;
  cubics: GraphCanvasCubic[];
  route?: GraphCanvasWireTieRoute;
};

function getGraphCanvasEdgeGeometry(
  sourcePoint: GraphCanvasPoint,
  targetPoint: GraphCanvasPoint,
  route: GraphCanvasWireTieRoute | undefined,
): GraphCanvasEdgeGeometry {
  const cubics = getGraphCanvasEdgeCubics(sourcePoint, targetPoint, route?.point);
  return {
    line: { path: getGraphCanvasCubicsPath(cubics) },
    sourcePoint,
    targetPoint,
    cubics,
    ...(route ? { route } : {}),
  };
}
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

type GraphCanvasKeyboardCancelProps = {
  isCancelKeyboardEvent?: (event: React.KeyboardEvent<HTMLDivElement>) => boolean;
  /**
   * Internal: replaces the built-in bare-arrow key matching for directional node navigation, so a
   * host with configurable hotkeys reuses this canvas's spatial index instead of scanning nodes.
   */
  getKeyboardNavigationDirection?: (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => GraphCanvasKeyboardDirection | null;
};

export function GraphCanvas({
  nodes,
  edges,
  groups = [],
  onGroupCollapsedChange,
  wireTies,
  onWireTiesChange,
  wireTieMode = false,
  onWireTieModeChange,
  annotations,
  onAnnotationsChange,
  enableAnnotations = true,
  editingAnnotationId,
  onEditingAnnotationIdChange,
  onNodesChange,
  onNodesChangeEnd,
  onEdgesChange,
  selectedNodeId,
  selectedEdgeId,
  selectedGroupId,
  selectedNodeIds,
  selectedEdgeIds,
  selectedGroupIds,
  hiddenNodeIds,
  hiddenEdgeIds,
  getNodeDragGroupIds,
  onNodePointerSelect,
  onSelectionChange,
  onSelectionStateChange,
  selectionMode = "multi",
  readOnly = false,
  defaultZoom = 1,
  zoom,
  onZoomChange,
  viewport,
  defaultViewport,
  onViewportChange,
  viewportControlRef,
  isConnectionValid = getGraphCanvasConnectionValidity,
  onConnectionStart,
  onConnectionCancel,
  onConnectionDrop,
  getNodeDropOnEdge,
  onNodeDropOnEdge,
  getEdgeMenuItems,
  edgeMenuLabel,
  getGroupMenuItems,
  groupMenuLabel,
  renderGroupTitle,
  onConnectionComplete,
  onConnectionDisconnect,
  onConnectionCreate,
  onConnectionRewire,
  onConnectionDelete,
  onConnectionReject,
  getConnectionRejectionMessage,
  showConnectionRejectionStatus = true,
  isCancelKeyboardEvent,
  getKeyboardNavigationDirection,
  minZoom = 0.5,
  maxZoom = 1.75,
  surfaceHeight = "32rem",
  canvasSize,
  showMiniMap = true,
  showGrid = true,
  showToolbar = true,
  showPortColumnHeaders = true,
  showNodeCategory = true,
  getNodeWidth,
  // Deprecated and ignored: minimized nodes are always one line (#48). Kept out of `props`.
  minimizedNodeLayout: _minimizedNodeLayout,
  enableMarqueeSelection = true,
  enablePan = true,
  enableWheelZoom = true,
  surfaceGestures,
  toolbarLabel = "Workflow",
  measurePorts = "auto",
  virtualization,
  semanticZoom,
  getNodeDetailLevel,
  onDetailLevelChange,
  nodeFinder,
  nodeFinderOpen,
  onNodeFinderOpenChange,
  dependencyTrace,
  defaultDependencyTrace,
  onDependencyTraceChange,
  workCounters,
  renderNodeBody,
  getNodeBodyHeight,
  renderMinimizedNodeContent,
  renderPortContent,
  getNodeMenuItems,
  nodeMenuLabel,
  renderNodeTitle,
  renderNodeActions,
  className,
  ...props
}: GraphCanvasProps & GraphCanvasKeyboardCancelProps) {
  // Fast interaction state (viewport, selection, drags, connections, surface gestures, pins) lives
  // in one headless controller. This component subscribes only to the domains it renders; the
  // viewport transform, marquee, and connection preview subscribe on their own.
  const [interaction] = React.useState(() =>
    createGraphCanvasInteractionController({
      defaultViewport,
      defaultZoom,
      defaultSelection: clearGraphEditorSelection(),
    }),
  );
  const [portPoints, setPortPoints] = React.useState<GraphCanvasPortPointMap>({});
  // Before the surface is measured, the window size bounds the first render so a large document
  // never mounts every node just to cull them in the next commit.
  const [surfaceArea, setSurfaceArea] = React.useState(() => ({
    scrollLeft: 0,
    scrollTop: 0,
    width: typeof window === "undefined" ? 0 : window.innerWidth,
    height: typeof window === "undefined" ? 0 : window.innerHeight,
  }));
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const suppressNextPortClickRef = React.useRef(false);
  /**
   * The element that holds the active gesture's pointer capture. `handOffFrom` (screen pixels) is
   * set while a pressed element holds it: once the pointer leaves the click tolerance around that
   * point, the surface takes the capture.
   */
  const gestureCaptureRef = React.useRef<GraphCanvasGestureCapture | null>(null);
  /** The element a connection drag hovers, by hit test (see `connection-drag-hover.ts`). */
  const connectionDragHoverRef = React.useRef<Element | null>(null);
  // The last refused connection attempt, shown in the status region until the next attempt. The
  // id rekeys the message so a repeated identical rejection is announced again.
  const [connectionRejection, setConnectionRejection] = React.useState<{
    id: number;
    rejection: GraphCanvasConnectionRejection;
  } | null>(null);
  const connectionRejectionIdRef = React.useRef(0);
  // The outcome of the last tie stroke, announced politely (#83).
  const [wireTieStatus, setWireTieStatus] = React.useState<{ id: number; message: string } | null>(
    null,
  );
  const wireTieStatusIdRef = React.useRef(0);
  // The outcome of the last note edit that is not visible where focus is (#218).
  const [annotationStatus, setAnnotationStatus] = React.useState<{
    id: number;
    message: string;
  } | null>(null);
  const annotationStatusIdRef = React.useRef(0);
  // Node or payload dragged over an Edge (#200): the host's verdict, asked once per hovered Edge.
  const edgeDropEnabled = !readOnly && Boolean(getNodeDropOnEdge || onNodeDropOnEdge);
  const edgeDropVerdictRef = React.useRef<{
    edgeId: string;
    item: GraphCanvasEdgeDropItem;
    verdict: GraphCanvasEdgeDropVerdict | null;
  } | null>(null);
  // The Edge (#200) or group (#221) context menu, and a touch press that opens one after a long
  // press.
  const [contextMenu, setContextMenu] = React.useState<GraphCanvasContextMenuState | null>(null);
  /**
   * The target whose menu is open (`edge:<id>` or `group:<id>`), read at event time to ignore a
   * second open of the same menu.
   */
  const contextMenuOpenRef = React.useRef<string | null>(null);
  const menuLongPressRef = React.useRef<{
    pointerId: number;
    start: GraphCanvasPoint;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const clearConnectionRejection = React.useCallback(() => setConnectionRejection(null), []);
  // Diagnostics sink; read through a ref so passing one never re-runs memos.
  const workRef = React.useRef(workCounters);
  workRef.current = workCounters;
  const selectionDocument = React.useMemo(() => ({ nodes, edges, groups }), [edges, groups, nodes]);
  const externalSelectionProvided =
    selectedNodeIds !== undefined ||
    selectedEdgeIds !== undefined ||
    selectedGroupIds !== undefined ||
    selectedNodeId !== undefined ||
    selectedEdgeId !== undefined ||
    selectedGroupId !== undefined;
  const controlledSelection = React.useMemo<GraphEditorSelectionState | undefined>(
    () =>
      externalSelectionProvided
        ? {
            nodeIds: selectedNodeIds
              ? [...selectedNodeIds]
              : selectedNodeId
                ? [selectedNodeId]
                : [],
            edgeIds: selectedEdgeIds
              ? [...selectedEdgeIds]
              : selectedEdgeId
                ? [selectedEdgeId]
                : [],
            groupIds: selectedGroupIds
              ? [...selectedGroupIds]
              : selectedGroupId
                ? [selectedGroupId]
                : [],
            primary:
              selectedNodeIds?.at(-1) || selectedNodeId
                ? ({
                    type: "node",
                    id: selectedNodeIds?.at(-1) ?? selectedNodeId!,
                  } as const)
                : selectedEdgeIds?.at(-1) || selectedEdgeId
                  ? ({
                      type: "edge",
                      id: selectedEdgeIds?.at(-1) ?? selectedEdgeId!,
                    } as const)
                  : selectedGroupIds?.at(-1) || selectedGroupId
                    ? ({
                        type: "group",
                        id: selectedGroupIds?.at(-1) ?? selectedGroupId!,
                      } as const)
                    : undefined,
          }
        : undefined,
    [
      externalSelectionProvided,
      selectedEdgeId,
      selectedEdgeIds,
      selectedGroupId,
      selectedGroupIds,
      selectedNodeId,
      selectedNodeIds,
    ],
  );
  // Latest props for event-time reads. Assigning options never notifies subscribers.
  interaction.setOptions({
    viewport,
    zoom,
    minZoom,
    maxZoom,
    onViewportChange,
    onZoomChange,
    selection: controlledSelection,
    normalizeSelection: (selection) => normalizeGraphEditorSelection(selectionDocument, selection),
    onSelectionCommit: (selection) => {
      onSelectionStateChange?.(selection);
      onSelectionChange?.(getCanvasSelection(selection));
    },
    onNodesChange,
    onNodesChangeEnd,
  });
  const currentSelection = useGraphCanvasInteractionSelector(interaction, "selection", (current) =>
    current.getSelection(),
  );
  const currentZoom = useGraphCanvasInteractionSelector(
    interaction,
    "viewport",
    (current) => current.getViewport().zoom,
  );
  // Semantic zoom (#160): the canvas detail level follows the zoom with hysteresis, so the level
  // holds while the zoom rests near a threshold. The box keeps the last level for the selector.
  const requestedSemanticZoom = resolveGraphCanvasSemanticZoom(semanticZoom);
  const resolvedSemanticZoom = React.useMemo(
    () => requestedSemanticZoom,
    // Only the resolved values matter, not the identity of an inline options object.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [
      requestedSemanticZoom.enabled,
      requestedSemanticZoom.labelsZoom,
      requestedSemanticZoom.fullZoom,
      requestedSemanticZoom.hysteresis,
    ],
  );
  const [detailLevelBox] = React.useState(() => ({
    current: null as GraphCanvasDetailLevel | null,
  }));
  const canvasDetailLevel = useGraphCanvasInteractionSelector(
    interaction,
    "viewport",
    React.useCallback(
      (current: typeof interaction) => {
        const level = getGraphCanvasDetailLevel(
          current.getViewport().zoom,
          resolvedSemanticZoom,
          detailLevelBox.current,
        );
        detailLevelBox.current = level;
        return level;
      },
      [detailLevelBox, resolvedSemanticZoom],
    ),
  );
  const canvasDetailLevelRef = React.useRef(canvasDetailLevel);
  canvasDetailLevelRef.current = canvasDetailLevel;
  const onDetailLevelChangeRef = React.useRef(onDetailLevelChange);
  onDetailLevelChangeRef.current = onDetailLevelChange;
  const reportedDetailLevelRef = React.useRef(canvasDetailLevel);
  React.useEffect(() => {
    if (reportedDetailLevelRef.current !== canvasDetailLevel) {
      reportedDetailLevelRef.current = canvasDetailLevel;
      onDetailLevelChangeRef.current?.(canvasDetailLevel);
    }
  }, [canvasDetailLevel]);
  // The node under a connection drag below full detail, drawn with its ports so it can be targeted.
  const [connectionHoverNodeId, setConnectionHoverNodeId] = React.useState<string | null>(null);
  const dragState = useGraphCanvasInteractionSelector(
    interaction,
    "nodeDrag",
    (current) => current.getState().nodeDrag,
  );
  const { focusedNodeId, keyboardTargetNodeId, hoveredEdgeId, focusedEdgeId } =
    useGraphCanvasInteractionSelector(interaction, "pins", (current) => current.getState().pins);
  // A tie move previews its position every pointer move; the stroke preview renders on its own.
  const wireTieDrag = useGraphCanvasInteractionSelector(
    interaction,
    "wireTie",
    (current) => current.getState().wireTie.drag,
  );
  const canEditWireTies = !readOnly && Boolean(onWireTiesChange);
  /** Whether a one-finger drag on the empty canvas starts a canvas gesture (#179). */
  const surfaceOwnsTouch =
    !readOnly && (enablePan || enableMarqueeSelection || (canEditWireTies && wireTieMode));
  const pendingConnection = useGraphCanvasInteractionSelector(
    interaction,
    "connection",
    (current) => current.getState().connection.pending,
  );
  // Only the structural part of a connection drag; the pointer position redraws the preview alone.
  const connectionDrag = useGraphCanvasInteractionSelector(
    interaction,
    "connection",
    (current) => getGraphCanvasConnectionDragStructure(current.getState().connection.drag),
    graphCanvasConnectionDragStructuresEqual,
  );
  // However a connection drag ends, what it hovered is left.
  const connectionDragActive = connectionDrag !== null;
  React.useEffect(() => {
    if (!connectionDragActive) {
      connectionDragHoverRef.current = moveGraphConnectionDragHover(
        connectionDragHoverRef.current,
        null,
      );
      setConnectionHoverNodeId(null);
    }
  }, [connectionDragActive]);
  const currentSelectedNodeIds = currentSelection.nodeIds;
  const currentSelectedEdgeIds = currentSelection.edgeIds;
  const currentSelectedGroupIds = currentSelection.groupIds ?? [];
  const currentSelectedNodeId =
    currentSelection.primary?.type === "node"
      ? currentSelection.primary.id
      : (currentSelectedNodeIds.at(-1) ?? null);
  const currentSelectedEdgeId =
    currentSelection.primary?.type === "edge"
      ? currentSelection.primary.id
      : (currentSelectedEdgeIds.at(-1) ?? null);
  const currentSelectedGroupId =
    currentSelection.primary?.type === "group"
      ? currentSelection.primary.id
      : (currentSelectedGroupIds.at(-1) ?? null);
  // Collapsed groups (#162) hide their members and internal Edges on top of the host's hidden ids.
  const collapseMembership = useGraphCanvasCollapseMembership(
    nodes,
    edges,
    groups,
    hiddenNodeIds,
    workRef.current,
  );
  const hostHiddenNodeIdSet = React.useMemo(() => new Set(hiddenNodeIds ?? []), [hiddenNodeIds]);
  const hiddenNodeIdSet = React.useMemo(() => {
    const ids = new Set(hiddenNodeIds ?? []);
    collapseMembership?.hiddenNodeIds.forEach((nodeId) => ids.add(nodeId));
    return ids;
  }, [collapseMembership, hiddenNodeIds]);
  const hiddenEdgeIdSet = React.useMemo(() => {
    const ids = new Set(hiddenEdgeIds ?? []);
    collapseMembership?.hiddenEdgeIds.forEach((edgeId) => ids.add(edgeId));
    return ids;
  }, [collapseMembership, hiddenEdgeIds]);
  const { visibleEdges, visibleEdgeIds } = React.useMemo(() => {
    if (workRef.current) workRef.current.edgeScans += 1;
    const visible: GraphCanvasEdge[] = [];
    const ids = new Set<string>();
    for (const edge of edges) {
      if (!hiddenEdgeIdSet.has(edge.id)) {
        visible.push(edge);
        ids.add(edge.id);
      }
    }
    return { visibleEdges: visible, visibleEdgeIds: ids };
  }, [edges, hiddenEdgeIdSet]);
  // Edge lookup for Edge drop hits from the spatial index; built only when the seam is used.
  const edgeDropEdgeById = React.useMemo(() => {
    if (!edgeDropEnabled) {
      return null;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    return new Map(visibleEdges.map((edge) => [edge.id, edge] as const));
  }, [edgeDropEnabled, visibleEdges]);
  // Wire ties (#83): committed slot routes for every live member, and the dragged tie's preview.
  const committedWireTies = wireTies ?? noWireTies;
  // Canvas notes (#218); `enableAnnotations={false}` draws, finds and edits none.
  const committedAnnotations = enableAnnotations ? (annotations ?? noAnnotations) : noAnnotations;
  const canEditAnnotations = enableAnnotations && !readOnly && Boolean(onAnnotationsChange);
  const tieRoutes = React.useMemo(
    () => getGraphCanvasWireTieRoutes(committedWireTies, visibleEdgeIds),
    [committedWireTies, visibleEdgeIds],
  );
  const draggedTieId = wireTieDrag?.tieId ?? null;
  const draggedTieMemberIds = React.useMemo(
    () =>
      draggedTieId
        ? (committedWireTies.find((tie) => tie.id === draggedTieId)?.edgeIds ?? noEdgeIds)
        : noEdgeIds,
    [committedWireTies, draggedTieId],
  );
  const draggedTiePosition = wireTieDrag?.moved ? wireTieDrag.position : null;
  const draggedTieRoutes = React.useMemo(() => {
    if (!draggedTieId || !draggedTiePosition) {
      return null;
    }
    const tie = committedWireTies.find((candidate) => candidate.id === draggedTieId);
    return tie
      ? getGraphCanvasWireTieRoutes(
          [{ ...tie, x: draggedTiePosition.x, y: draggedTiePosition.y }],
          visibleEdgeIds,
        )
      : null;
    // The position object changes per move; its coordinates are what matter.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [
    committedWireTies,
    draggedTieId,
    draggedTiePosition?.x,
    draggedTiePosition?.y,
    visibleEdgeIds,
  ]);
  const nodeById = React.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(nodes.map((node) => [node.id, node] as const));
  }, [nodes]);
  const layoutOptions = React.useMemo(
    () => ({
      showPortColumnHeaders,
      ...(renderNodeBody && getNodeBodyHeight
        ? { nodeBodyHeight: getNodeBodyHeight as (node: unknown) => number }
        : {}),
      ...(getNodeWidth ? { nodeWidth: getNodeWidth as (node: unknown) => number | undefined } : {}),
    }),
    [getNodeBodyHeight, getNodeWidth, renderNodeBody, showPortColumnHeaders],
  );
  const selectedNode = currentSelectedNodeId ? nodeById.get(currentSelectedNodeId) : undefined;
  const selectedEdge = React.useMemo(
    () => edges.find((edge) => edge.id === currentSelectedEdgeId),
    [currentSelectedEdgeId, edges],
  );
  const nodeBounds = React.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(
      nodes.map((node) => {
        const size = getGraphNodeSize(node, layoutOptions);
        return [node.id, { x: node.x, y: node.y, width: size.width, height: size.height }];
      }),
    );
  }, [layoutOptions, nodes]);
  const { projection: collapseProjection, portPoints: collapsedPortPoints } =
    useGraphCanvasCollapseProjection(
      collapseMembership,
      nodes,
      edges,
      groups,
      hiddenNodeIds,
      nodeBounds,
      graphNodeSizeFallback,
    );
  // Edges attach to a collapsed group's boundary port rows instead of hidden member ports.
  const edgePortPoints = React.useMemo(
    () => (collapsedPortPoints ? { ...portPoints, ...collapsedPortPoints } : portPoints),
    [collapsedPortPoints, portPoints],
  );
  const groupBounds = React.useMemo(() => {
    if (groups.length === 0) {
      return noGroupBounds;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    const bounds = getGraphEditorGroupBounds(
      selectionDocument,
      (node) => {
        const bounds = nodeBounds.get(node.id);
        return bounds ?? { x: node.x, y: node.y, ...graphNodeSizeFallback() };
      },
      { hiddenNodeIds },
    );
    // A collapsed group's frame is its card, for drawing, culling and marquee selection.
    return collapseProjection
      ? bounds.map((group) => {
          const card = collapseProjection.groupById.get(group.groupId);
          return card ? { ...group, bounds: card.bounds } : group;
        })
      : bounds;
  }, [collapseProjection, groups.length, hiddenNodeIds, nodeBounds, selectionDocument]);
  const requestedVirtualization = resolveGraphCanvasVirtualization(virtualization);
  const resolvedVirtualization = React.useMemo(
    () => requestedVirtualization,
    // Only the resolved values matter, not the identity of an inline options object.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [
      requestedVirtualization.enabled,
      requestedVirtualization.threshold,
      requestedVirtualization.overscan,
    ],
  );
  const cullingEligible = shouldGraphCanvasCullNodes(nodes.length, resolvedVirtualization);
  const nodeBoundsRef = React.useRef(nodeBounds);
  nodeBoundsRef.current = nodeBounds;
  // One retained index over every node (hidden ones included) serves render culling, drag
  // snapping, marquee selection, and keyboard navigation; each consumer filters hidden nodes.
  const nodeIndexTracker = React.useMemo(
    () =>
      createGraphCanvasNodeIndexTracker(
        (node) =>
          nodeBoundsRef.current.get(node.id) ?? {
            x: node.x,
            y: node.y,
            ...getGraphNodeSize(node, layoutOptions),
          },
      ),
    [layoutOptions],
  );
  const nodeIndex = React.useMemo(
    () => nodeIndexTracker.sync(nodes, workRef.current),
    [nodeIndexTracker, nodes],
  );
  // Panning only rerenders the canvas when culling depends on the viewport position.
  const cullingViewport = useGraphCanvasInteractionSelector(interaction, "viewport", (current) =>
    cullingEligible ? current.getViewport() : null,
  );
  const visibleGraphBounds = React.useMemo(
    () =>
      cullingViewport
        ? getGraphCanvasVisibleGraphBounds({ viewport: cullingViewport, ...surfaceArea })
        : null,
    [cullingViewport, surfaceArea],
  );
  const pinnedNodeIds = React.useMemo(
    () =>
      getGraphCanvasInteractionPinnedNodeIds({
        nodeDrag: dragState,
        focusedNodeId,
        keyboardTargetNodeId,
        pending: pendingConnection,
        drag: connectionDrag,
      }),
    [connectionDrag, dragState, focusedNodeId, keyboardTargetNodeId, pendingConnection],
  );
  const renderPlan = React.useMemo(() => {
    const plan = planGraphCanvasNodeRender({
      nodes,
      hiddenNodeIds: hiddenNodeIdSet,
      index: nodeIndex,
      visibleBounds: visibleGraphBounds,
      zoom: currentZoom,
      virtualization: resolvedVirtualization,
      pinnedNodeIds,
      nodeIds: nodeById,
    });
    const work = workRef.current;
    if (work) {
      work.nodePlans += 1;
      work.nodeCandidates += plan.stats.nodesConsidered;
      work.nodesRendered += plan.stats.nodesRendered;
    }
    return plan;
  }, [
    currentZoom,
    hiddenNodeIdSet,
    nodeById,
    nodeIndex,
    nodes,
    pinnedNodeIds,
    resolvedVirtualization,
    visibleGraphBounds,
  ]);
  const renderedNodeIds = renderPlan.renderedNodeIds;
  const nodeLayerIndex = React.useMemo(() => {
    if (workRef.current) workRef.current.nodeScans += 1;
    return new Map(nodes.map((node, index) => [node.id, index + 1]));
  }, [nodes]);
  const renderedNodes = React.useMemo(() => {
    if (!renderedNodeIds) {
      if (!collapseMembership) {
        return nodes;
      }
      // Collapsed members are never mounted, unlike nodes the host hides.
      if (workRef.current) workRef.current.nodeScans += 1;
      return nodes.filter((node) => !collapseMembership.hiddenNodeIds.has(node.id));
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    return nodes.filter((node) => renderedNodeIds.has(node.id));
  }, [collapseMembership, nodes, renderedNodeIds]);
  // Nodes drawn in more detail than the canvas level (#160): the focused node in full, so focus
  // and its editing controls stay where they are, and the nodes of a connection gesture (and the
  // node a drag hovers) with their ports, so they can be targeted at any zoom.
  const revealedNodeLevels = React.useMemo(() => {
    const levels = new Map<string, GraphCanvasDetailLevel>();
    for (const nodeId of getGraphCanvasInteractionPinnedNodeIds({
      nodeDrag: null,
      focusedNodeId: null,
      keyboardTargetNodeId: null,
      pending: pendingConnection,
      drag: connectionDrag,
    })) {
      levels.set(nodeId, "labels");
    }
    if (connectionHoverNodeId) levels.set(connectionHoverNodeId, "labels");
    if (focusedNodeId) levels.set(focusedNodeId, "full");
    return levels;
  }, [connectionDrag, connectionHoverNodeId, focusedNodeId, pendingConnection]);
  const nodeDetailLevels = React.useMemo(() => {
    const levels = new Map<string, GraphCanvasDetailLevel>();
    let ports = 0;
    for (const node of renderedNodes) {
      const level = getGraphCanvasNodeDetailLevel(
        canvasDetailLevel,
        getNodeDetailLevel?.(node, canvasDetailLevel),
        revealedNodeLevels.get(node.id),
      );
      levels.set(node.id, level);
      if (level !== "overview") {
        ports += (node.inputs?.length ?? 0) + (node.outputs?.length ?? 0);
      }
    }
    if (workRef.current) {
      workRef.current.nodeDetailPlans += 1;
      workRef.current.portsRendered += ports;
    }
    return levels;
  }, [canvasDetailLevel, getNodeDetailLevel, renderedNodes, revealedNodeLevels]);
  const renderedGroupBounds = React.useMemo(() => {
    const queryBounds = renderPlan.queryBounds;
    return queryBounds
      ? groupBounds.filter((group) => boundsIntersect(group.bounds, queryBounds))
      : groupBounds;
  }, [groupBounds, renderPlan.queryBounds]);

  // Node finder (#161): open state is controllable; the search entries exist only while it is open.
  const finderOptions = resolveGraphCanvasNodeFinder(nodeFinder);
  const [internalFinderOpen, setInternalFinderOpen] = React.useState(false);
  const finderOpen = finderOptions.enabled && (nodeFinderOpen ?? internalFinderOpen);
  const setFinderOpen = (open: boolean) => {
    if (nodeFinderOpen === undefined) {
      setInternalFinderOpen(open);
    }
    onNodeFinderOpenChange?.(open);
  };
  const getNodeSearchText = finderOptions.getNodeSearchText;
  const nodeSearch = React.useMemo(() => {
    if (!finderOpen) {
      return null;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    // Members of a collapsed group (#162) stay findable: choosing one reveals it.
    return createGraphEditorNodeSearch(nodes, {
      groups,
      getNodeSearchText,
      excludeNodeIds: collapseMembership ? hostHiddenNodeIdSet : hiddenNodeIdSet,
      // Notes are found by their text (#218); a note on a node the host hides is not.
      annotations:
        committedAnnotations.length > 0
          ? committedAnnotations.filter(
              (annotation) => !isGraphCanvasAnnotationHidden(annotation, hostHiddenNodeIdSet),
            )
          : undefined,
    });
  }, [
    committedAnnotations,
    collapseMembership,
    finderOpen,
    getNodeSearchText,
    groups,
    hiddenNodeIdSet,
    hostHiddenNodeIdSet,
    nodes,
  ]);
  const finderLimit = finderOptions.limit;
  const searchNodes = React.useCallback(
    (query: string): GraphEditorNodeSearchResults => {
      const results = nodeSearch?.search(query, { limit: finderLimit }) ?? noNodeSearchResults;
      const work = workRef.current;
      if (work && results.candidates > 0) {
        work.nodeSearches += 1;
        work.nodeSearchCandidates += results.candidates;
      }
      return results;
    },
    [finderLimit, nodeSearch],
  );
  // A chosen result's node receives DOM focus once it has rendered (it is pinned while culling);
  // selection and viewport are already committed when it is chosen.
  const [pendingNodeFocus, setPendingNodeFocus] = React.useState<string | null>(null);
  // A chosen node inside a collapsed group (#162), focused once the host has expanded the group.
  // It waits for the next membership the host renders, however late the host applies the change.
  const [pendingNodeReveal, setPendingNodeReveal] = React.useState<{
    nodeId: string;
    membership: typeof collapseMembership;
  } | null>(null);

  // Dependency trace (#161): controllable roots and direction; the walk reads the document
  // context's edge lists, built only while a trace is shown.
  const [internalDependencyTrace, setInternalDependencyTrace] = React.useState(
    defaultDependencyTrace ?? null,
  );
  const requestedTrace = dependencyTrace === undefined ? internalDependencyTrace : dependencyTrace;
  const changeDependencyTrace = (next: GraphCanvasDependencyTrace | null) => {
    if (dependencyTrace === undefined) {
      setInternalDependencyTrace(next);
    }
    onDependencyTraceChange?.(next);
  };
  // Roots as a key, so a node drag (new node objects, same ids) never retraces.
  const traceRootKey = requestedTrace
    ? requestedTrace.nodeIds.filter((nodeId) => nodeById.has(nodeId)).join("\u0000")
    : "";
  const traceDirection = requestedTrace?.direction ?? "upstream";
  const traceActive = traceRootKey !== "";
  const traceAdjacency = React.useMemo(
    () => {
      if (!traceActive) {
        return null;
      }
      const work = workRef.current;
      if (work) {
        work.nodeScans += 1;
        work.edgeScans += 1;
      }
      return createGraphEditorDocumentContext({ nodes, edges } as unknown as GraphEditorDocument);
    },
    // Topology lives in `edges`; moving nodes never changes it. The node list only scopes which
    // edges count, so its length (an added or removed node) is enough to rebuild on.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [traceActive, edges, nodes.length],
  );
  const traceResult = React.useMemo(() => {
    if (!traceAdjacency || !traceRootKey) {
      return null;
    }
    const trace = traceGraphEditorDependencies(
      traceAdjacency,
      traceRootKey.split("\u0000"),
      traceDirection,
    );
    const work = workRef.current;
    if (work) {
      work.dependencyTraces += 1;
      work.dependencyTraceVisits += trace.visits;
    }
    return trace;
  }, [traceAdjacency, traceDirection, traceRootKey]);
  const traceDescription = traceResult
    ? describeGraphEditorDependencyTrace(
        traceResult,
        traceResult.rootNodeIds.length === 1
          ? (nodeById.get(traceResult.rootNodeIds[0]!)?.label ?? traceResult.rootNodeIds[0]!)
          : `${traceResult.rootNodeIds.length} nodes`,
      )
    : "";

  const nodeByIdRef = React.useRef(nodeById);
  nodeByIdRef.current = nodeById;
  const tieRoutesRef = React.useRef(tieRoutes);
  tieRoutesRef.current = tieRoutes;
  const collapsedPortPointsRef = React.useRef(collapsedPortPoints);
  collapsedPortPointsRef.current = collapsedPortPoints;
  // Edge relevance comes from computed port geometry of the authoritative node positions, never
  // from DOM measurements, so culled nodes and unmeasured surfaces give the same answer. A tied
  // edge's bounds include its tie slot, so a tie crossing the viewport keeps its members.
  const edgeIndexTracker = React.useMemo(
    () =>
      cullingEligible
        ? createGraphCanvasEdgeIndexTracker((edge) =>
            getGraphCanvasRoutedEdgeCurveBounds(
              getWorkflowEdgeEndpointPoint(
                nodeByIdRef.current,
                edge,
                "source",
                collapsedPortPointsRef.current ?? undefined,
                layoutOptions,
              ),
              getWorkflowEdgeEndpointPoint(
                nodeByIdRef.current,
                edge,
                "target",
                collapsedPortPointsRef.current ?? undefined,
                layoutOptions,
              ),
              tieRoutesRef.current.get(edge.id)?.point,
            ),
          )
        : null,
    // Moved collapsed-group anchors re-index every Edge; they move only with collapsed members.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [collapsedPortPoints, cullingEligible, layoutOptions],
  );
  const edgeIndex = React.useMemo(
    () => edgeIndexTracker?.sync(visibleEdges, nodes, workRef.current, tieRoutes) ?? null,
    [edgeIndexTracker, nodes, tieRoutes, visibleEdges],
  );
  const pinnedEdgeIds = React.useMemo(
    () =>
      getGraphCanvasInteractionPinnedEdgeIds(
        currentSelectedEdgeIds,
        hoveredEdgeId,
        connectionDrag,
        focusedEdgeId ? [focusedEdgeId, ...draggedTieMemberIds] : draggedTieMemberIds,
      ),
    [connectionDrag, currentSelectedEdgeIds, draggedTieMemberIds, focusedEdgeId, hoveredEdgeId],
  );
  const edgeRenderPlan = React.useMemo(() => {
    const plan = planGraphCanvasEdgeRender({
      edges: visibleEdges,
      index: edgeIndex,
      queryBounds: renderPlan.queryBounds,
      pinnedEdgeIds,
      edgeIds: visibleEdgeIds,
    });
    const work = workRef.current;
    if (work) {
      work.edgePlans += 1;
      work.edgeCandidates += plan.stats.edgesConsidered;
    }
    return plan;
  }, [edgeIndex, pinnedEdgeIds, renderPlan.queryBounds, visibleEdgeIds, visibleEdges]);
  const renderedEdgeIds = edgeRenderPlan.renderedEdgeIds;
  const renderedEdges = React.useMemo(() => {
    if (!renderedEdgeIds) {
      return visibleEdges;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    return visibleEdges.filter((edge) => renderedEdgeIds.has(edge.id));
  }, [renderedEdgeIds, visibleEdges]);
  const edgeGeometry = React.useMemo(() => {
    if (workRef.current) workRef.current.edgeGeometry += renderedEdges.length;
    return new Map(
      renderedEdges.map((edge) => [
        edge.id,
        getGraphCanvasEdgeGeometry(
          getWorkflowEdgeEndpointPoint(nodeById, edge, "source", edgePortPoints, layoutOptions),
          getWorkflowEdgeEndpointPoint(nodeById, edge, "target", edgePortPoints, layoutOptions),
          tieRoutes.get(edge.id),
        ),
      ]),
    );
  }, [edgePortPoints, layoutOptions, nodeById, renderedEdges, tieRoutes]);
  // While a tie moves, only its members' paths are regenerated per pointer move.
  const draggedEdgeGeometry = React.useMemo(() => {
    if (!draggedTieRoutes) {
      return null;
    }
    const geometry = new Map<string, GraphCanvasEdgeGeometry>();
    for (const [edgeId, route] of draggedTieRoutes) {
      const base = edgeGeometry.get(edgeId);
      if (base) {
        geometry.set(edgeId, getGraphCanvasEdgeGeometry(base.sourcePoint, base.targetPoint, route));
      }
    }
    if (workRef.current) workRef.current.edgeGeometry += geometry.size;
    return geometry;
  }, [draggedTieRoutes, edgeGeometry]);
  const getEdgeGeometry = (edgeId: string) =>
    draggedEdgeGeometry?.get(edgeId) ?? edgeGeometry.get(edgeId);
  const getEdgeRoute = (edgeId: string) => draggedTieRoutes?.get(edgeId) ?? tieRoutes.get(edgeId);

  /**
   * The Edge whose drawn path is under `point` (graph coordinates) for a node or payload drag
   * (#200), never one of `excludeNodeId`'s own Edges. Candidates come from the edge spatial index
   * when the canvas keeps one (large graphs), otherwise from the edge render plan, which then
   * holds every visible Edge of a small graph. Paths are the rendered geometry, ties included.
   */
  const hitTestDropEdge = (point: GraphCanvasPoint, zoom: number, excludeNodeId?: string) => {
    const tolerance = getGraphCanvasEdgeDropTolerance(zoom);
    const work = workRef.current;
    const visitsBefore = work && edgeIndex ? edgeIndex.getStats().candidateVisits : 0;
    const candidateEdges =
      edgeIndex && edgeDropEdgeById
        ? edgeIndex.query(getGraphCanvasEdgeDropQueryBounds(point, tolerance)).flatMap((edgeId) => {
            const edge = edgeDropEdgeById.get(edgeId);
            return edge ? [edge] : [];
          })
        : renderedEdges;
    const byId = new Map<string, GraphCanvasEdge>();
    const candidates: GraphCanvasEdgeHitCandidate[] = [];
    for (const edge of candidateEdges) {
      if (edge.sourceNodeId === excludeNodeId || edge.targetNodeId === excludeNodeId) {
        continue;
      }
      const geometry = getEdgeGeometry(edge.id);
      if (geometry) {
        byId.set(edge.id, edge);
        candidates.push({ id: edge.id, cubics: geometry.cubics });
      }
    }
    const hit = findGraphCanvasEdgeNearPoint(point, tolerance, candidates);
    if (work) {
      work.edgeHitQueries += 1;
      work.edgeHitCandidates += edgeIndex
        ? edgeIndex.getStats().candidateVisits - visitsBefore
        : hit.tested;
    }
    return hit.edgeId ? (byId.get(hit.edgeId) ?? null) : null;
  };

  /** Clears the Edge drop preview and forgets the host's verdicts. */
  const clearEdgeDrop = () => {
    edgeDropVerdictRef.current = null;
    interaction.setEdgeDropCandidate(null);
  };

  /**
   * Hit-tests the dragged `item` at `graphPoint` and previews the host's verdict on the Edge
   * there. The host is asked again only when the hovered Edge or the dragged node changes.
   * Returns the shown candidate, if any.
   */
  const updateEdgeDropCandidate = (
    item: GraphCanvasEdgeDropItem,
    graphPoint: GraphCanvasPoint,
    clientPoint: GraphCanvasPoint,
    pointerType: string,
  ): GraphCanvasEdgeDropCandidate | null => {
    if (interaction.isEdgeDropDisarmed()) {
      return null;
    }
    const edge = hitTestDropEdge(
      graphPoint,
      interaction.getViewport().zoom,
      item.type === "node" ? item.nodeId : undefined,
    );
    if (!edge) {
      interaction.setEdgeDropCandidate(null);
      return null;
    }
    const cached = edgeDropVerdictRef.current;
    let verdict: GraphCanvasEdgeDropVerdict | null;
    if (
      cached &&
      cached.edgeId === edge.id &&
      cached.item.type === item.type &&
      (item.type === "external" ||
        (cached.item.type === "node" && cached.item.nodeId === item.nodeId))
    ) {
      verdict = cached.verdict;
    } else {
      verdict = getNodeDropOnEdge
        ? (getNodeDropOnEdge({ edge, item, graphPoint, clientPoint, pointerType }) ?? null)
        : item.type === "node"
          ? graphCanvasValidEdgeDropVerdict
          : null;
      edgeDropVerdictRef.current = { edgeId: edge.id, item, verdict };
    }
    if (!verdict) {
      interaction.setEdgeDropCandidate(null);
      return null;
    }
    const candidate = { edgeId: edge.id, item, verdict, graphPoint };
    interaction.setEdgeDropCandidate(candidate);
    return candidate;
  };
  // Tied edges by id, for tie labels and the reveal; built only when the document has ties.
  const tiedEdgeById = React.useMemo(() => {
    const byId = new Map<string, GraphCanvasEdge>();
    if (tieRoutes.size === 0) {
      return byId;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    for (const edge of visibleEdges) {
      if (tieRoutes.has(edge.id)) {
        byId.set(edge.id, edge);
      }
    }
    return byId;
  }, [tieRoutes, visibleEdges]);
  // Ties render like nodes: those whose handle meets the culling bounds, plus the dragged tie.
  const renderedWireTies = React.useMemo(() => {
    if (committedWireTies.length === 0) {
      return [];
    }
    const queryBounds = renderPlan.queryBounds;
    return committedWireTies.flatMap((tie) => {
      const memberIds = tie.edgeIds.filter((edgeId) => tieRoutes.get(edgeId)?.tieId === tie.id);
      if (memberIds.length === 0) {
        return [];
      }
      if (
        queryBounds &&
        tie.id !== draggedTieId &&
        !boundsIntersect(getGraphCanvasWireTieBounds(tie, memberIds.length), queryBounds)
      ) {
        return [];
      }
      return [{ tie, memberIds }];
    });
  }, [committedWireTies, draggedTieId, renderPlan.queryBounds, tieRoutes]);
  // A tied edge that is hovered, focused or selected shows its whole route and both ports, so a
  // tidy bundle never hides which ports an edge connects.
  const revealedEdgeId = [hoveredEdgeId, focusedEdgeId, currentSelectedEdgeId].find(
    (edgeId): edgeId is string => Boolean(edgeId && tieRoutes.has(edgeId)),
  );
  const revealedEdge = revealedEdgeId ? tiedEdgeById.get(revealedEdgeId) : undefined;
  // Canvas notes (#218): drawn like ties (culled to the rendered area), with the focused, edited
  // or dragged note pinned so keyboard focus and an open editor are never unmounted.
  const [internalEditingAnnotationId, setInternalEditingAnnotationId] = React.useState<
    string | null
  >(null);
  const currentEditingAnnotationId = canEditAnnotations
    ? editingAnnotationId !== undefined
      ? editingAnnotationId
      : internalEditingAnnotationId
    : null;
  const setEditingAnnotation = (annotationId: string | null) => {
    if (editingAnnotationId === undefined) {
      setInternalEditingAnnotationId(annotationId);
    }
    onEditingAnnotationIdChange?.(annotationId);
  };
  // An editor whose note is gone (deleted, or its creation undone) closes, so the same id never
  // reopens it later.
  const editingAnnotationMissing =
    currentEditingAnnotationId !== null &&
    !committedAnnotations.some((annotation) => annotation.id === currentEditingAnnotationId);
  const setEditingAnnotationRef = React.useRef(setEditingAnnotation);
  setEditingAnnotationRef.current = setEditingAnnotation;
  React.useEffect(() => {
    if (editingAnnotationMissing) {
      setEditingAnnotationRef.current(null);
    }
  }, [editingAnnotationMissing]);
  const [focusedAnnotationId, setFocusedAnnotationId] = React.useState<string | null>(null);
  const draggedAnnotationId = useGraphCanvasInteractionSelector(
    interaction,
    "annotation",
    (current) => current.getState().annotation.drag?.annotationId ?? null,
  );
  const annotationsIconOnly = canvasDetailLevel === "overview";
  const renderedAnnotations = React.useMemo(
    () =>
      getGraphCanvasRenderedAnnotations(committedAnnotations, {
        hiddenNodeIds: hiddenNodeIdSet,
        queryBounds: renderPlan.queryBounds,
        pinnedIds: [focusedAnnotationId, currentEditingAnnotationId, draggedAnnotationId],
        iconOnly: annotationsIconOnly,
      }),
    [
      annotationsIconOnly,
      committedAnnotations,
      currentEditingAnnotationId,
      draggedAnnotationId,
      focusedAnnotationId,
      hiddenNodeIdSet,
      renderPlan.queryBounds,
    ],
  );
  useIsomorphicLayoutEffect(() => {
    if (!cullingEligible) {
      return;
    }
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    const measure = () => {
      setSurfaceArea((current) =>
        current.width === surface.clientWidth &&
        current.height === surface.clientHeight &&
        current.scrollLeft === surface.scrollLeft &&
        current.scrollTop === surface.scrollTop
          ? current
          : {
              scrollLeft: surface.scrollLeft,
              scrollTop: surface.scrollTop,
              width: surface.clientWidth,
              height: surface.clientHeight,
            },
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [cullingEligible]);

  React.useEffect(() => () => interaction.dispose(), [interaction]);

  /**
   * Toolbar zoom keeps the graph point at the middle of the visible surface in place, so stepping
   * back in after a fit or an overview returns to the same place (#160).
   */
  const commitZoom = (nextZoom: number) => {
    const surface = surfaceRef.current;
    const { zoom } = interaction.getViewport();
    if (!surface || !(surface.clientWidth > 0) || !(zoom > 0)) {
      interaction.setZoom(nextZoom);
      return;
    }
    interaction.zoomAt(
      {
        x: surface.scrollLeft + surface.clientWidth / 2,
        y: surface.scrollTop + surface.clientHeight / 2,
      },
      nextZoom / zoom,
    );
  };

  const getCanvasSelection = React.useCallback(
    (selection: GraphEditorSelectionState): GraphCanvasSelection => {
      const primary =
        selection.primary ??
        (selection.nodeIds.at(-1)
          ? ({ type: "node", id: selection.nodeIds.at(-1)! } as const)
          : selection.edgeIds.at(-1)
            ? ({ type: "edge", id: selection.edgeIds.at(-1)! } as const)
            : selection.groupIds?.at(-1)
              ? ({ type: "group", id: selection.groupIds.at(-1)! } as const)
              : null);
      if (!primary) {
        return null;
      }
      if (primary.type === "node") {
        const node = nodeById.get(primary.id);
        return node ? { type: "node", id: primary.id, node } : null;
      }
      if (primary.type === "edge") {
        const edge = edges.find((candidate) => candidate.id === primary.id);
        return edge ? { type: "edge", id: primary.id, edge } : null;
      }
      return { type: "group", id: primary.id };
    },
    [edges, nodeById],
  );

  // Controlled and uncontrolled selections share the controller's single commit path.
  const commitSelectionState = interaction.commitSelection;

  const getSelectionModeFromEvent = (
    event: Pick<React.PointerEvent | React.MouseEvent, "ctrlKey" | "metaKey" | "shiftKey">,
  ): GraphEditorSelectionMode =>
    selectionMode === "multi" && (event.ctrlKey || event.metaKey)
      ? "toggle"
      : selectionMode === "multi" && event.shiftKey
        ? "extend"
        : "replace";

  const selectItem = React.useCallback(
    (
      item: GraphEditorSelectionItem,
      mode: GraphEditorSelectionMode = "replace",
      selection = currentSelection,
    ) => {
      commitSelectionState(updateGraphEditorSelection(selectionDocument, selection, item, mode));
    },
    [commitSelectionState, currentSelection, selectionDocument],
  );

  const selectEdge = React.useCallback(
    (edge: GraphCanvasEdge, mode: GraphEditorSelectionMode = "replace") => {
      selectItem({ type: "edge", id: edge.id }, mode);
    },
    [selectItem],
  );

  /** What selecting `node` by pointer selects: the node, or what `onNodePointerSelect` maps it to. */
  const getNodePointerSelectionItem = React.useCallback(
    (node: GraphCanvasNodeData): GraphEditorSelectionItem | null => {
      const pointerSelection = onNodePointerSelect?.(node.id);
      if (pointerSelection === undefined) {
        return { type: "node", id: node.id };
      }
      return pointerSelection?.type === "node" ||
        pointerSelection?.type === "edge" ||
        pointerSelection?.type === "group"
        ? { type: pointerSelection.type, id: pointerSelection.id }
        : null;
    },
    [onNodePointerSelect],
  );

  /** Keyboard activation of a node's select button; pointer presses go through the press. */
  const selectNodeFromKeyboard = React.useCallback(
    (node: GraphCanvasNodeData) => {
      commitSelectionState(
        replaceGraphEditorSelection(selectionDocument, getNodePointerSelectionItem(node)),
      );
    },
    [commitSelectionState, getNodePointerSelectionItem, selectionDocument],
  );

  const removeEdge = (edge: GraphCanvasEdge, reason: GraphCanvasDisconnectReason) => {
    if (onConnectionDelete) {
      onConnectionDelete(edge, reason);
    } else {
      onEdgesChange?.(edges.filter((currentEdge) => currentEdge.id !== edge.id));
    }
    onConnectionDisconnect?.(edge, reason);
    if (currentSelectedEdgeId === edge.id) {
      commitSelectionState(clearGraphEditorSelection());
    }
  };

  const getConnectionValidity = React.useCallback(
    (connection: GraphCanvasConnection, ignoreEdgeId?: string) =>
      isConnectionValid({
        nodes,
        edges,
        ...connection,
        ignoreEdgeId,
      }),
    [edges, isConnectionValid, nodes],
  );

  // The checker's verdict is surfaced as-is; the canvas never re-validates or reinterprets it.
  const formatConnectionRejection = React.useCallback(
    (rejection: Omit<GraphCanvasConnectionRejection, "message">) =>
      getConnectionRejectionMessage?.(rejection) ??
      describeGraphCanvasConnectionRejection({
        nodes: nodeById,
        connection: rejection.connection,
        validity: rejection.validity,
      }),
    [getConnectionRejectionMessage, nodeById],
  );

  const reportConnectionRejection = React.useCallback(
    (rejection: Omit<GraphCanvasConnectionRejection, "message">) => {
      const nextRejection = { ...rejection, message: formatConnectionRejection(rejection) };
      connectionRejectionIdRef.current += 1;
      setConnectionRejection({ id: connectionRejectionIdRef.current, rejection: nextRejection });
      onConnectionReject?.(nextRejection);
    },
    [formatConnectionRejection, onConnectionReject],
  );

  // The hover preview of the same verdict, worded exactly like the rejection a drop would report.
  const describeConnectionDragRejection = React.useCallback(
    (drag: GraphCanvasConnectionDrag) => {
      const validity = drag.targetValidity;
      if (!drag.targetNodeId || !drag.targetPortId || !validity || validity.valid) {
        return null;
      }
      return formatConnectionRejection({
        operation: drag.type === "new" ? "create" : "rewire",
        input: "pointer",
        connection: getGraphCanvasDragConnection(drag, drag.targetNodeId, drag.targetPortId),
        ...(drag.type === "new" ? {} : { edgeId: drag.edge.id }),
        validity,
      });
    },
    [formatConnectionRejection],
  );

  // Connection-target states for the rendered nodes while a gesture is in progress (#49). They
  // come from the same checker and sentences as a drop, and are recomputed per gesture, not per
  // pointer move, so the per-node objects stay stable for memoized nodes.
  const gestureType = connectionDrag?.type ?? (pendingConnection ? "new" : undefined);
  const gestureSourceNodeId =
    connectionDrag?.type === "new" ? connectionDrag.sourceNodeId : pendingConnection?.sourceNodeId;
  const gestureSourcePortId =
    connectionDrag?.type === "new" ? connectionDrag.sourcePortId : pendingConnection?.sourcePortId;
  const gestureEdge = connectionDrag && connectionDrag.type !== "new" ? connectionDrag.edge : null;
  const gestureInput: GraphCanvasConnectionAttemptInput = connectionDrag ? "pointer" : "keyboard";
  const connectionTargets = React.useMemo(() => {
    const gesture: GraphCanvasConnectionGesture | null =
      readOnly || !gestureType
        ? null
        : gestureType === "new"
          ? gestureSourceNodeId !== undefined && gestureSourcePortId !== undefined
            ? { type: "new", sourceNodeId: gestureSourceNodeId, sourcePortId: gestureSourcePortId }
            : null
          : gestureEdge
            ? { type: gestureType, edge: gestureEdge }
            : null;
    if (!gesture) {
      return graphCanvasNoConnectionTargets;
    }
    return getGraphCanvasConnectionTargets({
      nodes,
      edges,
      gesture,
      candidateNodes: renderedNodes,
      isConnectionValid,
      describeRejection: (connection, validity) =>
        formatConnectionRejection({
          operation: gesture.type === "new" ? "create" : "rewire",
          input: gestureInput,
          connection,
          ...(gesture.type === "new" ? {} : { edgeId: gesture.edge.id }),
          validity,
        }),
    });
  }, [
    edges,
    formatConnectionRejection,
    gestureEdge,
    gestureInput,
    gestureSourceNodeId,
    gestureSourcePortId,
    gestureType,
    isConnectionValid,
    nodes,
    readOnly,
    renderedNodes,
  ]);

  const addConnection = React.useCallback(
    (connection: GraphCanvasConnection, input: GraphCanvasConnectionAttemptInput) => {
      const validity = getConnectionValidity(connection);

      if (!validity.valid) {
        reportConnectionRejection({ operation: "create", input, connection, validity });
        return false;
      }
      clearConnectionRejection();

      const handled =
        onConnectionCreate?.(connection) === true || onConnectionComplete?.(connection) === true;
      if (!handled) {
        onEdgesChange?.([
          ...edges,
          {
            id: `edge-${connection.sourceNodeId}-${connection.sourcePortId}-${connection.targetNodeId}-${connection.targetPortId}`,
            ...connection,
          },
        ]);
      }
      return true;
    },
    [
      clearConnectionRejection,
      edges,
      getConnectionValidity,
      onConnectionComplete,
      onConnectionCreate,
      onEdgesChange,
      reportConnectionRejection,
    ],
  );

  const rewireConnection = React.useCallback(
    (
      edge: GraphCanvasEdge,
      connection: GraphCanvasConnection,
      input: GraphCanvasConnectionAttemptInput,
    ) => {
      const validity = getConnectionValidity(connection, edge.id);

      if (!validity.valid) {
        reportConnectionRejection({
          operation: "rewire",
          input,
          connection,
          edgeId: edge.id,
          validity,
        });
        return false;
      }
      clearConnectionRejection();

      const nextEdge = { ...edge, ...connection };
      const handled = onConnectionRewire?.(edge, connection) === true;
      if (!handled) {
        onEdgesChange?.(
          edges.map((currentEdge) => (currentEdge.id === edge.id ? nextEdge : currentEdge)),
        );
      }
      onConnectionDisconnect?.(edge, "rewire");
      commitSelectionState({
        nodeIds: [],
        edgeIds: [edge.id],
        primary: { type: "edge", id: edge.id },
      });
      return true;
    },
    [
      clearConnectionRejection,
      commitSelectionState,
      edges,
      getConnectionValidity,
      onConnectionDisconnect,
      onConnectionRewire,
      onEdgesChange,
      reportConnectionRejection,
    ],
  );

  const deleteSelection = () => {
    if (readOnly) {
      return;
    }
    // Hidden members of a collapsed group (#162) are never deleted from the keyboard.
    if (
      collapseMembership &&
      (currentSelectedNodeIds.some((nodeId) => collapseMembership.hiddenNodeIds.has(nodeId)) ||
        currentSelectedEdgeIds.some((edgeId) => collapseMembership.hiddenEdgeIds.has(edgeId)))
    ) {
      const actionable = foldGraphEditorSelectionIntoCollapsedGroups(
        currentSelection,
        collapseMembership,
      );
      const nodeIds = new Set(actionable.nodeIds);
      const edgeIds = new Set(actionable.edgeIds);
      if (nodeIds.size === 0 && edgeIds.size === 0) {
        return;
      }
      onNodesChange?.(nodes.filter((node) => !nodeIds.has(node.id)));
      onEdgesChange?.(
        edges.filter(
          (edge) =>
            !edgeIds.has(edge.id) &&
            !nodeIds.has(edge.sourceNodeId) &&
            !nodeIds.has(edge.targetNodeId),
        ),
      );
      commitSelectionState(clearGraphEditorSelection());
      return;
    }

    if (selectedNode) {
      const incidentEdges = edges.filter(
        (edge) => edge.sourceNodeId === selectedNode.id || edge.targetNodeId === selectedNode.id,
      );
      onNodesChange?.(nodes.filter((node) => node.id !== selectedNode.id));
      onEdgesChange?.(
        edges.filter(
          (edge) => edge.sourceNodeId !== selectedNode.id && edge.targetNodeId !== selectedNode.id,
        ),
      );
      incidentEdges.forEach((edge) => onConnectionDisconnect?.(edge, "node-delete"));
      commitSelectionState(clearGraphEditorSelection());
      return;
    }

    if (selectedEdge) {
      removeEdge(selectedEdge, "edge-delete");
      return;
    }

    if (currentSelectedNodeIds.length > 0 || currentSelectedEdgeIds.length > 0) {
      const nodeIds = new Set(currentSelectedNodeIds);
      const edgeIds = new Set(currentSelectedEdgeIds);
      onNodesChange?.(nodes.filter((node) => !nodeIds.has(node.id)));
      onEdgesChange?.(
        edges.filter(
          (edge) =>
            !edgeIds.has(edge.id) &&
            !nodeIds.has(edge.sourceNodeId) &&
            !nodeIds.has(edge.targetNodeId),
        ),
      );
      commitSelectionState(clearGraphEditorSelection());
    }
  };

  /**
   * Ends a node drag; only a `released` pointer can turn a drag that never moved into a click.
   * `report: false` skips `onNodesChangeEnd`, for a drop the host took (#200).
   */
  const finishNodeDrag = (released = false, report = true) => {
    edgeDropVerdictRef.current = null;
    interaction.endNodeDrag(nodes, released, report);
  };

  /**
   * Offers a single dragged node released over an Edge with a valid verdict to `onNodeDropOnEdge`
   * (#200). Returns true when the host took the drop.
   */
  const completeNodeEdgeDrop = (
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
  ) => {
    const {
      nodeDrag,
      edgeDrop: { candidate },
    } = interaction.getState();
    if (
      readOnly ||
      !onNodeDropOnEdge ||
      !nodeDrag ||
      !candidate ||
      candidate.item.type !== "node" ||
      !candidate.verdict.valid
    ) {
      return false;
    }
    const edge = edgeDropEdgeById?.get(candidate.edgeId);
    if (!edge) {
      return false;
    }
    const drop: GraphCanvasEdgeDrop = {
      edge,
      item: candidate.item,
      verdict: candidate.verdict,
      graphPoint: getGraphCanvasPointerPoint(
        event,
        viewportRef.current,
        interaction.getViewport().zoom,
      ),
      clientPoint: getWorkflowPointer(event),
      pointerType: getGraphCanvasPointerType(event),
      nodes: interaction.getNodeDragNodes(nodes),
    };
    return onNodeDropOnEdge(drop) === true;
  };

  /** Reports one wire-tie change; returns false when ties are read-only or nothing changes. */
  const commitWireTieChange = (change: GraphEditorWireTieChange) => {
    if (!onWireTiesChange || readOnly) {
      return false;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    const nextWireTies = applyGraphEditorWireTieChange(
      committedWireTies,
      change,
      new Set(edges.map((edge) => edge.id)),
    );
    if (nextWireTies === committedWireTies) {
      return false;
    }
    onWireTiesChange(nextWireTies, change);
    return true;
  };

  /** Reports one note change (#218); returns false when notes are read-only or nothing changes. */
  const commitAnnotationChange = (change: GraphEditorAnnotationChange) => {
    if (!onAnnotationsChange || !canEditAnnotations) {
      return false;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    const nextAnnotations = applyGraphEditorAnnotationChange(committedAnnotations, change, {
      nodeIds: nodeById,
      groupIds: new Set(groups.map((group) => group.id)),
    });
    if (nextAnnotations === committedAnnotations) {
      return false;
    }
    onAnnotationsChange(nextAnnotations, change);
    return true;
  };

  const announceAnnotation = (message: string) => {
    annotationStatusIdRef.current += 1;
    setAnnotationStatus({ id: annotationStatusIdRef.current, message });
  };

  const describeAnnotationTarget = (target: GraphEditorAnnotationTarget) =>
    target.type === "node"
      ? nodeById.get(target.id)?.label || undefined
      : groups.find((group) => group.id === target.id)?.label || undefined;

  /** Every node and group a note can be attached to, nearest first (menu open only). */
  const getAnnotationAttachCandidates = (annotation: GraphEditorAnnotation) =>
    getGraphCanvasAnnotationAttachCandidates(annotation, [
      ...nodes.flatMap((node) => {
        const bounds = hiddenNodeIdSet.has(node.id) ? undefined : nodeBounds.get(node.id);
        return bounds
          ? [
              {
                target: { type: "node" as const, id: node.id },
                label: node.label || node.id,
                bounds,
              },
            ]
          : [];
      }),
      ...groupBounds.map((group) => ({
        target: { type: "group" as const, id: group.groupId },
        label: groups.find((candidate) => candidate.id === group.groupId)?.label || group.groupId,
        bounds: group.bounds,
      })),
    ]);

  const removeAnnotation = (annotation: GraphEditorAnnotation) => {
    if (commitAnnotationChange({ type: "remove", annotationIds: [annotation.id] })) {
      const title = getGraphEditorAnnotationTitle(annotation, 40);
      announceAnnotation(title ? `Deleted note “${title}”.` : "Deleted note.");
      surfaceRef.current?.focus({ preventScroll: true });
    }
  };

  /**
   * Adds a note (#218) with its editor open: attached beside the primary selected node or group,
   * else centered in the visible area. One undoable step; the text is a second one.
   */
  const addAnnotation = () => {
    if (!canEditAnnotations) {
      return;
    }
    const primary = currentSelection.primary;
    const target: GraphEditorAnnotationTarget | undefined =
      primary?.type === "node" && nodeBounds.has(primary.id) && !hiddenNodeIdSet.has(primary.id)
        ? { type: "node", id: primary.id }
        : primary?.type === "group" && groupBounds.some((group) => group.groupId === primary.id)
          ? { type: "group", id: primary.id }
          : undefined;
    const annotation = createGraphEditorAnnotation(committedAnnotations, {
      ...(target
        ? {
            target,
            targetBounds:
              target.type === "node"
                ? nodeBounds.get(target.id)
                : groupBounds.find((group) => group.groupId === target.id)?.bounds,
          }
        : {}),
      visibleBounds: getVisibleGraphBounds() ?? undefined,
    });
    if (commitAnnotationChange({ type: "create", annotation })) {
      setEditingAnnotation(annotation.id);
    }
  };

  /** Ends a note move or resize: a press that moved commits one change, a tap only focuses. */
  const finishAnnotationDrag = () => {
    const drag = interaction.endAnnotationDrag();
    if (!drag || !drag.moved) {
      return;
    }
    if (drag.mode === "move") {
      if (drag.rect.x !== drag.origin.x || drag.rect.y !== drag.origin.y) {
        commitAnnotationChange({
          type: "move",
          annotationId: drag.annotationId,
          x: drag.rect.x,
          y: drag.rect.y,
        });
      }
    } else if (drag.rect.width !== drag.origin.width || drag.rect.height !== drag.origin.height) {
      commitAnnotationChange({
        type: "resize",
        annotationId: drag.annotationId,
        width: drag.rect.width,
        height: drag.rect.height,
      });
    }
  };

  const announceWireTie = (message: string) => {
    wireTieStatusIdRef.current += 1;
    setWireTieStatus({ id: wireTieStatusIdRef.current, message });
  };

  /** Ends a tie move: a press that moved commits one move, a tap only focuses the tie. */
  const finishWireTieDrag = () => {
    const drag = interaction.endWireTieDrag();
    if (
      !drag ||
      !drag.moved ||
      (drag.position.x === drag.origin.x && drag.position.y === drag.origin.y)
    ) {
      return;
    }
    commitWireTieChange({
      type: "move",
      tieId: drag.tieId,
      x: drag.position.x,
      y: drag.position.y,
    });
  };

  const getWireTieStrokeCandidates = () =>
    renderedEdges.flatMap((edge) => {
      const geometry = getEdgeGeometry(edge.id);
      return geometry ? [{ id: edge.id, cubics: geometry.cubics }] : [];
    });

  /** Ends a tie stroke: `commit` ties the crossed edges, otherwise the preview is discarded. */
  const finishWireTieStroke = (commit: boolean) => {
    const stroke = interaction.endWireTieStroke();
    if (!stroke) {
      return;
    }
    if (wireTieMode) {
      onWireTieModeChange?.(false);
    }
    if (!commit) {
      return;
    }
    const plan = planGraphCanvasWireTieFromStroke(stroke, getWireTieStrokeCandidates());
    if (!plan) {
      announceWireTie("Draw across connections to tie them.");
      return;
    }
    if (
      commitWireTieChange({
        type: "create",
        tie: {
          id: createGraphEditorWireTieId(committedWireTies),
          edgeIds: plan.edgeIds,
          x: plan.position.x,
          y: plan.position.y,
        },
      })
    ) {
      announceWireTie(
        `Tied ${plan.edgeIds.length} ${plan.edgeIds.length === 1 ? "connection" : "connections"}.`,
      );
    }
  };

  const getConnectionDragCandidate = (
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
    drag: GraphCanvasConnectionDrag,
  ) => {
    const direction = drag.type === "rewire-source" ? "output" : "input";
    const portElement = getGraphCanvasPortElementFromPoint(event.clientX, event.clientY, direction);
    const nodeElement = portElement?.closest<HTMLElement>("[data-slot='workflow-builder-node']");
    const nodeId = nodeElement?.dataset.nodeId;
    const portId = portElement?.dataset.portId;

    if (!nodeId || !portId) {
      // Off a port the preview is neutral again, so a stale verdict never lingers.
      return { targetValid: undefined, targetValidity: undefined };
    }

    const validity = getConnectionValidity(
      getGraphCanvasDragConnection(drag, nodeId, portId),
      drag.type === "new" ? undefined : drag.edge.id,
    );

    return {
      targetNodeId: nodeId,
      targetPortId: portId,
      targetValid: validity.valid,
      targetValidity: validity,
    };
  };

  /** One owner per press and per pointer: see `acceptsInput` on the interaction controller. */
  const acceptsInput = (event: GraphCanvasInputEvent) =>
    interaction.acceptsInput(event.type, isGraphCanvasPointerEvent(event) ? event : undefined);
  /**
   * Gates the canvas's press handlers (surface, node, group frame): a press inside an overlay the
   * canvas opened, such as a portaled menu whose React events bubble through these handlers, is the
   * overlay's and never a canvas press (#214). Moves and releases stay ungated, so a gesture still
   * ends wherever its pointer is released.
   */
  const acceptsPress = (event: GraphCanvasInputEvent) =>
    !isGraphCanvasOverlayTarget(event.target, surfaceRef.current) && acceptsInput(event);

  const handlePointerMove = (
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) => {
    if (readOnly || !acceptsInput(event)) {
      return;
    }
    handOffGraphCanvasGestureCapture(gestureCaptureRef, event, surfaceRef.current);
    // Event-time reads: surface gestures and connection drags are not rendered by this component,
    // so their latest state comes from the controller rather than from the last render.
    const {
      surfaceGesture,
      connection,
      nodeDrag: dragState,
      wireTie,
      annotation,
    } = interaction.getState();
    const eventZoom = interaction.getViewport().zoom;

    if (annotation.drag) {
      interaction.updateAnnotationDrag(getWorkflowPointer(event), eventZoom, {
        threshold: graphCanvasAnnotationDragThreshold,
        minSize: graphEditorAnnotationMinSize,
      });
      return;
    }

    if (wireTie.stroke) {
      interaction.updateWireTieStroke(
        getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom),
      );
      return;
    }

    if (wireTie.drag) {
      interaction.updateWireTieDrag(
        getWorkflowPointer(event),
        eventZoom,
        graphCanvasWireTieDragThreshold,
      );
      return;
    }

    if (surfaceGesture.marquee) {
      interaction.updateMarquee(getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom));
      return;
    }

    if (surfaceGesture.pan) {
      interaction.updatePan(getWorkflowPointer(event));
      return;
    }

    if (connection.drag) {
      // The capture hides the pointer from what it passes over: hover reaches targets by hit test.
      connectionDragHoverRef.current = moveGraphConnectionDragHover(
        connectionDragHoverRef.current,
        getGraphConnectionDragHoverTarget(event.clientX, event.clientY),
      );
      // Below full detail a hovered node may not draw its ports yet; it reveals them (#160).
      if (canvasDetailLevelRef.current !== "full") {
        const hoverNodeId =
          document
            .elementFromPoint?.(event.clientX, event.clientY)
            ?.closest<HTMLElement>("[data-slot='workflow-builder-node']")?.dataset.nodeId ?? null;
        setConnectionHoverNodeId((current) => (current === hoverNodeId ? current : hoverNodeId));
      }
      const pointerPoint = getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom);
      interaction.updateConnectionDrag(
        pointerPoint,
        getConnectionDragCandidate(event, connection.drag),
        onConnectionStart,
      );
      return;
    }

    if (!dragState) {
      return;
    }
    const pointer = getWorkflowPointer(event);
    const draggedNode = nodeById.get(dragState.nodeId);

    if (!draggedNode) {
      return;
    }
    const nodeDragMoved = interaction.trackNodeDragPointer(pointer);

    const rawPosition = {
      x: Math.round(dragState.originalX + (pointer.x - dragState.startX) / eventZoom),
      y: Math.round(dragState.originalY + (pointer.y - dragState.startY) / eventZoom),
    };
    const work = workRef.current;
    const snapVisitsBefore = work ? nodeIndex.getStats().candidateVisits : 0;
    // A collapsed group (#162) drags its hidden members: nothing snaps to or from hidden ports.
    const draggingCollapsed = collapseMembership?.hiddenNodeIds.has(dragState.nodeId) ?? false;
    const snapCandidateIds = draggingCollapsed
      ? []
      : queryGraphEditorNodesNearBounds(
          nodeIndex,
          getGraphCanvasSnapQueryBounds(draggedNode, rawPosition, layoutOptions),
          { distance: graphCanvasSnapDistance, excludeNodeIds: dragState.nodeIds },
        ).filter((nodeId) => !collapseMembership?.hiddenNodeIds.has(nodeId));
    if (work) {
      work.snapQueries += 1;
      work.snapCandidates += nodeIndex.getStats().candidateVisits - snapVisitsBefore;
      // Moving the dragged nodes produces the next node array.
      work.nodeScans += 1;
    }
    const snapCandidates = snapCandidateIds.flatMap((nodeId) => {
      const candidate = nodeById.get(nodeId);
      return candidate ? [candidate] : [];
    });
    const nextPosition = getGraphCanvasSnappedNodePosition(
      draggedNode,
      snapCandidates,
      rawPosition,
      layoutOptions,
    );
    const delta = {
      x: nextPosition.x - dragState.originalX,
      y: nextPosition.y - dragState.originalY,
    };
    const shouldCommitImmediately =
      nextPosition.x !== rawPosition.x || nextPosition.y !== rawPosition.y;
    const nextNodes = nodes.map((node) => {
      const originalPosition = dragState.originalPositions[node.id];
      return originalPosition
        ? { ...node, x: originalPosition.x + delta.x, y: originalPosition.y + delta.y }
        : node;
    });
    interaction.scheduleNodesChange(nextNodes, shouldCommitImmediately);
    // One dragged node over an Edge previews its insertion (#200); several never do.
    if (edgeDropEnabled && nodeDragMoved && dragState.nodeIds.length === 1 && !draggingCollapsed) {
      updateEdgeDropCandidate(
        { type: "node", nodeId: dragState.nodeId },
        getGraphCanvasPointerPoint(event, viewportRef.current, eventZoom),
        pointer,
        getGraphCanvasPointerType(event),
      );
    }
  };

  const handleNodePointerDown = React.useCallback(
    (
      event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
      node: GraphCanvasNodeData,
    ) => {
      // One owner per press: the compatibility mouse event of a pointer press is refused (#176),
      // and a press in an overlay the node opened, such as its menu, is the overlay's (#214).
      if (
        isGraphCanvasOverlayTarget(event.target, surfaceRef.current) ||
        !interaction.acceptsInput(event.type, isGraphCanvasPointerEvent(event) ? event : undefined)
      ) {
        return;
      }
      interaction.setKeyboardTarget(null);
      const mode = getSelectionModeFromEvent(event);
      // Event-time read: the press must see the selection it changes, not the last render's.
      const selectionBefore = interaction.getSelection();
      const item = getNodePointerSelectionItem(node);
      const itemSelected =
        item !== null && isGraphCanvasSelectionItemSelected(selectionBefore, item);
      // Only a declared drag surface starts a drag (#46), so body controls focus, toggle and
      // select text without moving the node.
      const startsDrag =
        !readOnly &&
        (event.button === 0 || event.button === undefined) &&
        isGraphNodeDragTarget(event.target) &&
        // A modifier press that removes the node from the selection drags nothing.
        !(mode === "toggle" && itemSelected);
      // A plain press on part of a multi-selection keeps it, so the whole selection drags; a
      // release without movement then narrows it to the pressed item (#176). Any other press
      // selects at once.
      const keepsSelection =
        startsDrag &&
        mode === "replace" &&
        itemSelected &&
        countGraphCanvasSelectionItems(selectionBefore) > 1;
      const selection = keepsSelection
        ? selectionBefore
        : commitSelectionState(
            item
              ? updateGraphEditorSelection(selectionDocument, selectionBefore, item, mode)
              : clearGraphEditorSelection(),
          );
      if (!startsDrag) {
        return;
      }
      const pointer = getWorkflowPointer(event);
      if (workRef.current) workRef.current.nodeScans += 1;
      const dragNodeIds = orderedGraphCanvasNodeIds(
        nodes,
        getGraphCanvasSelectionDragNodeIds(selection, node.id, groups, getNodeDragGroupIds),
      );
      const originalPositions = Object.fromEntries(
        dragNodeIds.flatMap((nodeId) => {
          const dragNode = nodeById.get(nodeId);
          return dragNode ? [[nodeId, { x: dragNode.x, y: dragNode.y }]] : [];
        }),
      ) as Record<string, GraphCanvasPoint>;
      interaction.beginNodeDrag({
        nodeId: node.id,
        nodeIds: dragNodeIds,
        startX: pointer.x,
        startY: pointer.y,
        originalX: firstNodePosition(node).x,
        originalY: firstNodePosition(node).y,
        originalPositions,
        ...(keepsSelection && item
          ? { clickSelection: replaceGraphEditorSelection(selectionDocument, item) }
          : {}),
      });
      // The pressed element keeps the drag even when a host renders over it on selection (#185).
      captureGraphCanvasGesturePointer(
        gestureCaptureRef,
        event,
        event.target instanceof Element ? event.target : event.currentTarget,
        true,
      );
    },
    // `getSelectionModeFromEvent` only reads `selectionMode`.
    [
      commitSelectionState,
      getNodeDragGroupIds,
      getNodePointerSelectionItem,
      groups,
      interaction,
      nodeById,
      nodes,
      readOnly,
      selectionDocument,
      selectionMode,
    ],
  );

  /** Selects what an ended marquee covers, through the retained spatial index. */
  const commitMarqueeSelection = (marqueeState: NonNullable<MarqueeState>) => {
    const bounds = normalizeGraphEditorBounds({
      x: marqueeState.startPoint.x,
      y: marqueeState.startPoint.y,
      width: marqueeState.pointerPoint.x - marqueeState.startPoint.x,
      height: marqueeState.pointerPoint.y - marqueeState.startPoint.y,
    });
    const work = workRef.current;
    const marqueeVisitsBefore = work ? nodeIndex.getStats().candidateVisits : 0;
    const nextSelection = getGraphEditorSelectionFromSpatialIndex(
      selectionDocument,
      bounds,
      nodeIndex,
      {
        mode: marqueeState.mode,
        selection: marqueeState.selectionBefore,
        excludeNodeIds: hiddenNodeIdSet,
        items: getGraphCanvasMarqueeEdgeAndGroupItems(visibleEdges, groupBounds, (edge) => {
          const geometry = edgeGeometry.get(edge.id);
          const waypoint = tieRoutes.get(edge.id)?.point;
          const endpoints = geometry
            ? [geometry.sourcePoint, geometry.targetPoint]
            : [
                getWorkflowEdgeEndpointPoint(
                  nodeById,
                  edge,
                  "source",
                  edgePortPoints,
                  layoutOptions,
                ),
                getWorkflowEdgeEndpointPoint(
                  nodeById,
                  edge,
                  "target",
                  edgePortPoints,
                  layoutOptions,
                ),
              ];
          return waypoint ? [...endpoints, waypoint] : endpoints;
        }),
      },
    );
    if (work) {
      work.marqueeQueries += 1;
      work.marqueeCandidates += nodeIndex.getStats().candidateVisits - marqueeVisitsBefore;
      // Edge selectables are tested directly, one pass over the visible edges.
      work.edgeScans += 1;
    }
    commitSelectionState(nextSelection);
  };

  const handleSurfacePointerDown = (
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) => {
    if (
      !acceptsPress(event) ||
      (event.button !== 0 && event.button !== undefined) ||
      isGraphCanvasInteractiveTarget(event.target) ||
      isGraphCanvasSurfaceChromePress(event)
    ) {
      return;
    }

    if (readOnly) {
      // No gestures, but a click on the empty canvas still clears the selection (#177).
      interaction.beginSurfacePress(getWorkflowPointer(event));
      return;
    }

    // The surface gesture bindings (#191) choose the gesture for the held modifiers. A touch press
    // is no mouse-button input: it keeps the built-in mapping, so one finger pans (#179).
    const dragAction = resolveGraphCanvasSurfaceDragAction(
      getGraphCanvasPointerType(event) === "touch"
        ? graphCanvasDefaultSurfaceGestures
        : surfaceGestures,
      getGraphCanvasModifierState(event),
      {
        pan: enablePan,
        marquee: enableMarqueeSelection,
        zoom: false,
        wireTie: canEditWireTies,
      },
    );

    // The tie tool turns every press into a tie stroke instead of a pan or marquee.
    if ((canEditWireTies && wireTieMode) || dragAction === "wire-tie") {
      // No text selection while drawing, and the canvas takes focus so Escape reaches it.
      event.preventDefault();
      surfaceRef.current?.focus({ preventScroll: true });
      interaction.beginWireTieStroke(
        getGraphCanvasPointerPoint(event, viewportRef.current, interaction.getViewport().zoom),
      );
      captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget);
      return;
    }

    if (dragAction === "marquee") {
      const canvasPoint = getGraphCanvasPointerPoint(
        event,
        viewportRef.current,
        interaction.getViewport().zoom,
      );
      interaction.beginMarquee({
        startPoint: canvasPoint,
        pointerPoint: canvasPoint,
        selectionBefore: interaction.getSelection(),
        mode: getSelectionModeFromEvent(event),
      });
      captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget);
      return;
    }

    if (dragAction === "pan") {
      interaction.beginPan(getWorkflowPointer(event));
      captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget);
    } else {
      interaction.beginSurfacePress(getWorkflowPointer(event));
    }
  };

  /**
   * Ends surface gestures. A tie stroke commits, and a press that never moved counts as an
   * empty-canvas click, only on a release (`release`, the release pointer).
   */
  const finishSurfaceGesture = (
    release?: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) => {
    finishWireTieStroke(release !== undefined);
    const marquee = interaction.endSurfaceGesture(release && getWorkflowPointer(release));
    if (marquee) {
      commitMarqueeSelection(marquee);
    }
  };

  /**
   * A release ends every gesture; it is the only end that commits or clicks. With the pointer
   * captured, it arrives here wherever the pointer is released.
   */
  const handleSurfaceRelease = (
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) => {
    if (!acceptsInput(event)) {
      return;
    }
    // The browser releases the capture itself after this event.
    gestureCaptureRef.current = null;
    completeConnectionDragFromPointer(event);
    // A taken Edge drop commits the dragged positions with its own edit.
    finishNodeDrag(true, !completeNodeEdgeDrop(event));
    finishWireTieDrag();
    finishAnnotationDrag();
    finishSurfaceGesture(event);
  };

  /**
   * Ends every gesture without a release (#178): a cancelled pointer, a lost capture, or a mouse
   * leaving the surface where pointer events never arrive. A node, tie or note drag keeps its last
   * position, a marquee selects nothing, a tie stroke is discarded, and a connection or rewire
   * drag is dropped, its preview included, without connecting or detaching anything.
   */
  const abortGestures = () => {
    releaseGraphCanvasGestureCapture(gestureCaptureRef);
    const connectionDrag = interaction.cancelConnectionDrag();
    if (connectionDrag?.type === "new" && connectionDrag.started) {
      onConnectionCancel?.();
    }
    finishNodeDrag();
    finishWireTieDrag();
    finishAnnotationDrag();
    finishSurfaceGesture();
  };

  const handleSurfaceGestureAbort = (
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) => {
    if (acceptsInput(event)) {
      abortGestures();
    }
  };

  /**
   * A capture lost while its gesture is active ends the gesture. Losses after a release or cancel,
   * and the pressed element's loss when the surface takes over, are not this gesture's end.
   */
  const handleLostPointerCapture = (event: React.PointerEvent<HTMLDivElement>) => {
    const capture = gestureCaptureRef.current;
    if (capture && capture.element === event.target && capture.pointerId === event.pointerId) {
      abortGestures();
    }
  };

  /**
   * Wheel pan and zoom, as the surface gesture bindings choose (#191). An unmapped wheel stays the
   * browser's (native scrolling of the surface), and so does a wheel over a popover inside the
   * canvas, which scrolls its own list.
   */
  const handleWheel = (event: WheelEvent) => {
    const surface = event.currentTarget;
    if (
      !(surface instanceof HTMLElement) ||
      isGraphCanvasOverlayTarget(event.target, surface) ||
      isGraphCanvasChromeTarget(event.target)
    ) {
      return;
    }
    const action = resolveGraphCanvasWheelAction(
      surfaceGestures,
      getGraphCanvasModifierState(event),
      { pan: enablePan, marquee: false, zoom: enableWheelZoom, wireTie: false },
    );
    if (action === "none") {
      return;
    }

    event.preventDefault();
    const delta = getGraphCanvasWheelDelta(event, {
      width: surface.clientWidth,
      height: surface.clientHeight,
    });
    if (action === "zoom") {
      const surfaceRect = surface.getBoundingClientRect();
      // The viewport transform lives in the scrolled content, so the anchor includes the scroll.
      interaction.zoomAt(
        {
          x: event.clientX - surfaceRect.left - surface.clientLeft + surface.scrollLeft,
          y: event.clientY - surfaceRect.top - surface.clientTop + surface.scrollTop,
        },
        getGraphCanvasWheelZoomFactor(
          surfaceGestures?.wheelZoom ?? graphCanvasDefaultSurfaceGestures.wheelZoom,
          delta,
        ),
      );
      return;
    }
    interaction.panBy(getGraphCanvasWheelPan(action, delta));
  };
  // A native, non-passive listener: React's wheel listener is passive and cannot keep the browser
  // from scrolling or zooming the page. The ref hands it the latest props without resubscribing.
  const handleWheelRef = React.useRef(handleWheel);
  handleWheelRef.current = handleWheel;
  React.useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    const listener = (event: WheelEvent) => handleWheelRef.current(event);
    surface.addEventListener("wheel", listener, { passive: false });
    return () => surface.removeEventListener("wheel", listener);
  }, []);

  const completeConnection = React.useCallback(
    (targetNodeId: string, targetPortId: string) => {
      // Event-time read: a pointer drop that just completed already cleared the pending source, so
      // the click that follows it is not a second (keyboard) attempt.
      const pending = interaction.getState().connection.pending;
      if (!pending || readOnly) {
        return;
      }

      const connected = addConnection(
        {
          sourceNodeId: pending.sourceNodeId,
          sourcePortId: pending.sourcePortId,
          targetNodeId,
          targetPortId,
        },
        "keyboard",
      );

      // A refused attempt keeps the source pending, so inputs stay enabled, focus stays on the
      // refusing port, and the user can pick another target or press Escape.
      if (connected) {
        interaction.setPendingConnection(null);
      }
    },
    [addConnection, interaction, readOnly],
  );

  // Reads the drag at event time, so its identity (passed to every node) survives pointer moves.
  const completeConnectionDragOnPort = React.useCallback(
    (direction: GraphCanvasPortDirection, nodeId: string, portId: string) => {
      const connectionDrag = interaction.getState().connection.drag;
      if (!connectionDrag || readOnly) {
        return false;
      }

      if (connectionDrag.type === "new" && direction === "input") {
        const completed = addConnection(
          {
            sourceNodeId: connectionDrag.sourceNodeId,
            sourcePortId: connectionDrag.sourcePortId,
            targetNodeId: nodeId,
            targetPortId: portId,
          },
          "pointer",
        );
        interaction.clearConnection();
        // Only the click the browser dispatches at the end of this same pointer gesture is
        // swallowed: it fires in the current task, so the flag is gone before any later keyboard
        // activation or click on a port (#174).
        suppressNextPortClickRef.current = true;
        window.setTimeout(() => {
          suppressNextPortClickRef.current = false;
        }, 0);
        return completed;
      }

      if (connectionDrag.type === "rewire-target" && direction === "input") {
        const completed = rewireConnection(
          connectionDrag.edge,
          {
            sourceNodeId: connectionDrag.edge.sourceNodeId,
            sourcePortId: connectionDrag.edge.sourcePortId,
            targetNodeId: nodeId,
            targetPortId: portId,
          },
          "pointer",
        );
        interaction.clearConnection();
        return completed;
      }

      if (connectionDrag.type === "rewire-source" && direction === "output") {
        const completed = rewireConnection(
          connectionDrag.edge,
          {
            sourceNodeId: nodeId,
            sourcePortId: portId,
            targetNodeId: connectionDrag.edge.targetNodeId,
            targetPortId: connectionDrag.edge.targetPortId,
          },
          "pointer",
        );
        interaction.clearConnection();
        return completed;
      }

      return false;
    },
    [addConnection, interaction, readOnly, rewireConnection],
  );

  const cancelOrDetachConnectionDrag = () => {
    const connectionDrag = interaction.getState().connection.drag;
    if (!connectionDrag || readOnly) {
      interaction.clearConnection();
      return;
    }

    if (connectionDrag.type === "new") {
      if (connectionDrag.started) {
        onConnectionCancel?.();
      }
      interaction.clearConnection();
      return;
    }

    removeEdge(connectionDrag.edge, "endpoint-detach");
    interaction.clearConnection();
  };

  const completeConnectionDragFromPointer = (
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
  ) => {
    const connectionDrag = interaction.getState().connection.drag;
    if (!connectionDrag || readOnly) {
      return;
    }

    const direction = connectionDrag.type === "rewire-source" ? "output" : "input";
    const portElement = getGraphCanvasPortElementFromPoint(event.clientX, event.clientY, direction);
    const nodeElement = portElement?.closest<HTMLElement>("[data-slot='workflow-builder-node']");
    const nodeId = nodeElement?.dataset.nodeId;
    const portId = portElement?.dataset.portId;

    if (nodeId && portId && completeConnectionDragOnPort(direction, nodeId, portId)) {
      return;
    }

    // A release on a matching port was an attempt (refused or not), never a drop.
    if (!portElement && reportConnectionDrop(event, connectionDrag)) {
      interaction.clearConnection();
      return;
    }

    cancelOrDetachConnectionDrag();
  };

  /**
   * Offers a drag released away from any port to `onConnectionDrop` (#193). A release within the
   * click tolerance of the press is a tap, not a drop. Returns true when the host took the drop.
   */
  const reportConnectionDrop = (
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
    connectionDrag: GraphCanvasConnectionDrag,
  ) => {
    if (!onConnectionDrop) {
      return false;
    }
    const { zoom } = interaction.getViewport();
    const graphPoint = getGraphCanvasPointerPoint(event, viewportRef.current, zoom);
    if (
      !isBeyondClickTolerance(
        { x: connectionDrag.startPoint.x * zoom, y: connectionDrag.startPoint.y * zoom },
        { x: graphPoint.x * zoom, y: graphPoint.y * zoom },
      )
    ) {
      return false;
    }
    const clientPoint = getWorkflowPointer(event);
    const target = getGraphCanvasConnectionDropTarget(
      document.elementFromPoint?.(clientPoint.x, clientPoint.y),
      surfaceRef.current,
      clientPoint,
    );
    if (!target) {
      return false;
    }
    const drop: GraphCanvasConnectionDrop = {
      ...getGraphCanvasConnectionDropOrigin(connectionDrag),
      ...target,
      clientPoint,
      graphPoint,
      pointerType: (isGraphCanvasPointerEvent(event) && event.pointerType) || "mouse",
    };
    return onConnectionDrop(drop) === true;
  };

  /**
   * HTML drag and drop over the canvas, such as a palette template (#200). Over an Edge the host's
   * verdict previews like a node drag; a valid one also accepts the drop. Hosts keep handling drops
   * elsewhere with their own `dragover`/`drop` listeners.
   */
  const handleSurfaceDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!edgeDropEnabled || !getNodeDropOnEdge || interaction.getState().nodeDrag) {
      return;
    }
    const candidate = updateEdgeDropCandidate(
      { type: "external", dataTransfer: event.dataTransfer ?? null },
      getGraphCanvasPointerPoint(event, viewportRef.current, interaction.getViewport().zoom),
      getWorkflowPointer(event),
      "mouse",
    );
    if (candidate?.verdict.valid) {
      event.preventDefault();
    }
  };

  const handleSurfaceDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (
      !edgeDropEnabled ||
      (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))
    ) {
      return;
    }
    clearEdgeDrop();
  };

  const handleSurfaceDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (!edgeDropEnabled || !getNodeDropOnEdge || interaction.getState().nodeDrag) {
      return;
    }
    const item: GraphCanvasEdgeDropItem = {
      type: "external",
      dataTransfer: event.dataTransfer ?? null,
    };
    const graphPoint = getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom,
    );
    const clientPoint = getWorkflowPointer(event);
    const candidate = updateEdgeDropCandidate(item, graphPoint, clientPoint, "mouse");
    clearEdgeDrop();
    const edge = candidate && edgeDropEdgeById?.get(candidate.edgeId);
    if (!candidate?.verdict.valid || !edge || !onNodeDropOnEdge) {
      return;
    }
    const taken =
      onNodeDropOnEdge({
        edge,
        item,
        verdict: candidate.verdict,
        graphPoint,
        clientPoint,
        pointerType: "mouse",
      }) === true;
    if (taken) {
      // The host's own canvas drop handler must not add the payload a second time.
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /** Opens the Edge menu when the host offers actions for `edge`; returns whether it opened. */
  const openEdgeMenu = (edge: GraphCanvasEdge, context: GraphCanvasEdgeMenuContext) => {
    const items = getEdgeMenuItems?.(edge) ?? [];
    if (items.length === 0) {
      return false;
    }
    if (
      !isGraphCanvasSelectionItemSelected(interaction.getSelection(), { type: "edge", id: edge.id })
    ) {
      selectEdge(edge);
    }
    cancelMenuLongPress();
    contextMenuOpenRef.current = `edge:${edge.id}`;
    setContextMenu((current) => ({
      kind: "edge",
      target: edge,
      items,
      context,
      open: true,
      openId: (current?.openId ?? 0) + 1,
    }));
    return true;
  };

  /**
   * Opens a group's menu (#221) when the host offers actions for it; returns whether it opened. A
   * group drag the press started (a touch long-press) ends first, unmoved, so the finger lifting
   * off the menu moves nothing.
   */
  const openGroupMenu = (
    group: GraphCanvasGroup,
    context: GraphCanvasGroupMenuContext,
    returnFocus: "trigger" | "frame",
  ) => {
    const items = getGroupMenuItems?.(group) ?? [];
    if (items.length === 0) {
      return false;
    }
    cancelMenuLongPress();
    if (interaction.getState().nodeDrag) {
      abortGestures();
    }
    if (
      !isGraphCanvasSelectionItemSelected(interaction.getSelection(), {
        type: "group",
        id: group.id,
      })
    ) {
      selectItem({ type: "group", id: group.id });
    }
    contextMenuOpenRef.current = `group:${group.id}`;
    setContextMenu((current) => ({
      kind: "group",
      target: group,
      items,
      context,
      open: true,
      returnFocus,
      openId: (current?.openId ?? 0) + 1,
    }));
    return true;
  };

  const closeContextMenu = React.useCallback(() => {
    contextMenuOpenRef.current = null;
    setContextMenu((current) => (current?.open ? { ...current, open: false } : current));
  }, []);

  /**
   * Back to what the menu belonged to (the Edge, or the group's trigger or frame), or to the canvas
   * when it is gone.
   */
  const restoreContextMenuFocus = React.useCallback((menu: GraphCanvasContextMenuState) => {
    const surface = surfaceRef.current;
    const slot =
      menu.kind === "edge"
        ? "workflow-builder-edge-hit"
        : menu.returnFocus === "trigger"
          ? "workflow-builder-group-menu-trigger"
          : "workflow-builder-group";
    const element = [
      ...(surface?.querySelectorAll<HTMLElement | SVGElement>(`[data-slot='${slot}']`) ?? []),
    ].find((candidate) =>
      menu.kind === "edge"
        ? candidate.dataset.edgeId === menu.target.id
        : candidate.dataset.groupId === menu.target.id,
    );
    (element ?? surface)?.focus({ preventScroll: true });
  }, []);

  const cancelMenuLongPress = () => {
    const press = menuLongPressRef.current;
    if (press) {
      clearTimeout(press.timer);
      menuLongPressRef.current = null;
    }
  };
  React.useEffect(
    () => () => {
      const press = menuLongPressRef.current;
      if (press) clearTimeout(press.timer);
    },
    [],
  );

  /**
   * Starts a touch long-press that calls `open` at the press point unless the finger moves past
   * the click tolerance or lifts first (#200, #221). Other pointers start nothing.
   */
  const startMenuLongPress = (
    event: React.PointerEvent<Element>,
    open: (context: GraphCanvasEdgeMenuContext) => void,
  ) => {
    if (event.pointerType !== "touch" || !event.isPrimary) {
      return;
    }
    cancelMenuLongPress();
    const start = getWorkflowPointer(event);
    const graphPoint = getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom,
    );
    menuLongPressRef.current = {
      pointerId: event.pointerId,
      start,
      timer: setTimeout(() => {
        menuLongPressRef.current = null;
        open({ input: "pointer", clientPoint: start, graphPoint });
      }, graphCanvasMenuLongPressDelay),
    };
  };

  /** Ends a pending long-press once its finger moves past the click tolerance. */
  const trackMenuLongPress = (event: React.PointerEvent<Element>) => {
    const press = menuLongPressRef.current;
    if (
      press &&
      press.pointerId === event.pointerId &&
      isBeyondClickTolerance(press.start, getWorkflowPointer(event))
    ) {
      cancelMenuLongPress();
    }
  };

  /** Whether a key opens a context menu: ContextMenu, or Shift+F10. */
  const isContextMenuKey = (event: React.KeyboardEvent<Element>) =>
    event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);

  /** The press point of a right-click, in client and graph coordinates. */
  const getContextMenuPressContext = (
    event: React.MouseEvent<Element>,
  ): GraphCanvasEdgeMenuContext => ({
    input: "pointer",
    clientPoint: getWorkflowPointer(event),
    graphPoint: getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom,
    ),
  });

  /** The client point of a graph point at the current pan and zoom. */
  const getGraphCanvasClientPoint = (point: GraphCanvasPoint): GraphCanvasPoint => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const { zoom } = interaction.getViewport();
    return rect ? { x: rect.left + point.x * zoom, y: rect.top + point.y * zoom } : point;
  };

  /** The graph point of a client point at the current pan and zoom. */
  const getGraphCanvasGraphPoint = (point: GraphCanvasPoint): GraphCanvasPoint => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const { zoom } = interaction.getViewport();
    return rect && zoom > 0
      ? { x: (point.x - rect.left) / zoom, y: (point.y - rect.top) / zoom }
      : point;
  };

  /**
   * Where a group menu opened from its trigger or the keyboard is anchored (#221): below the
   * trigger while it is in view, else at the visible part of the frame's header or the card's, so
   * a group wider or taller than the visible canvas still gets its menu on screen.
   */
  const getGroupMenuAnchor = (
    groupId: string,
    input: "pointer" | "keyboard",
  ): GraphCanvasGroupMenuContext => {
    const surface = surfaceRef.current;
    const find = (slot: string) =>
      [...(surface?.querySelectorAll<HTMLElement>(`[data-slot='${slot}']`) ?? [])].find(
        (element) => element.dataset.groupId === groupId,
      );
    const visible = surface?.getBoundingClientRect();
    const trigger = find("workflow-builder-group-menu-trigger")?.getBoundingClientRect();
    const inView = (rect: DOMRect) =>
      !visible ||
      (rect.left >= visible.left &&
        rect.right <= visible.right &&
        rect.top >= visible.top &&
        rect.bottom <= visible.bottom);
    let clientPoint: GraphCanvasPoint;
    if (trigger && (trigger.width > 0 || trigger.height > 0) && inView(trigger)) {
      clientPoint = { x: trigger.left, y: trigger.bottom };
    } else {
      const frameRect = find("workflow-builder-group")?.getBoundingClientRect();
      const inset = 8;
      const clamp = (value: number, min: number, max: number) =>
        Math.min(Math.max(value, min), Math.max(min, max));
      clientPoint =
        frameRect && visible
          ? {
              x: clamp(frameRect.left + inset, visible.left + inset, visible.right - inset),
              y: clamp(frameRect.top, visible.top + inset, visible.bottom - inset),
            }
          : frameRect
            ? { x: frameRect.left, y: frameRect.top }
            : { x: 0, y: 0 };
    }
    return { input, clientPoint, graphPoint: getGraphCanvasGraphPoint(clientPoint) };
  };

  /** Right-click and long-press on one group's frame or card (#221); none without the seam. */
  const getGroupFrameMenuHandlers = (group: GraphCanvasGroup) =>
    getGroupMenuItems
      ? {
          "aria-haspopup": "menu" as const,
          onContextMenu: (event: React.MouseEvent<HTMLDivElement>) => {
            event.preventDefault();
            event.stopPropagation();
            cancelMenuLongPress();
            // A long press already opened it, or the keyboard did before its native event.
            if (contextMenuOpenRef.current === `group:${group.id}`) {
              return;
            }
            openGroupMenu(group, getContextMenuPressContext(event), "frame");
          },
          onPointerMove: trackMenuLongPress,
          onPointerUp: cancelMenuLongPress,
          onPointerCancel: cancelMenuLongPress,
        }
      : null;

  /** ContextMenu or Shift+F10 on a focused frame or card opens the group's menu (#221). */
  const handleGroupMenuKey = (
    event: React.KeyboardEvent<HTMLDivElement>,
    group: GraphCanvasGroup,
  ) => {
    if (!getGroupMenuItems || !isContextMenuKey(event)) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    openGroupMenu(group, getGroupMenuAnchor(group.id, "keyboard"), "frame");
    return true;
  };

  /** Edge-menu handlers for one Edge's hit path; none without `getEdgeMenuItems`. */
  const getEdgeMenuHandlers = (edge: GraphCanvasEdge) =>
    getEdgeMenuItems
      ? {
          "aria-haspopup": "menu" as const,
          onContextMenu: (event: React.MouseEvent<SVGPathElement>) => {
            event.preventDefault();
            cancelMenuLongPress();
            // A long press already opened it, or the keyboard did before its native event.
            if (contextMenuOpenRef.current === `edge:${edge.id}`) {
              return;
            }
            openEdgeMenu(edge, getContextMenuPressContext(event));
          },
          onPointerDown: (event: React.PointerEvent<SVGPathElement>) =>
            startMenuLongPress(event, (context) => openEdgeMenu(edge, context)),
          onPointerMove: trackMenuLongPress,
          onPointerUp: cancelMenuLongPress,
          onPointerCancel: cancelMenuLongPress,
        }
      : null;

  /** ContextMenu or Shift+F10 on a focused Edge opens its menu at the Edge's middle. */
  const handleEdgeMenuKey = (event: React.KeyboardEvent<SVGPathElement>, edge: GraphCanvasEdge) => {
    if (!getEdgeMenuItems || !isContextMenuKey(event)) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    const geometry = getEdgeGeometry(edge.id);
    const graphPoint = geometry
      ? getGraphCanvasEdgeAnchorPoint(geometry.cubics)
      : getWorkflowEdgeEndpointPoint(nodeById, edge, "source", edgePortPoints, layoutOptions);
    openEdgeMenu(edge, {
      input: "keyboard",
      graphPoint,
      clientPoint: getGraphCanvasClientPoint(graphPoint),
    });
    return true;
  };

  // The minimap draws a collapsed group's card instead of its members (#162).
  const miniMapNodes = React.useMemo(
    () =>
      collapseMembership
        ? nodes.filter((node) => !collapseMembership.hiddenNodeIds.has(node.id))
        : nodes,
    [collapseMembership, nodes],
  );
  const toggleGroupCollapsed = React.useCallback(
    (groupId: string, collapsed: boolean) => onGroupCollapsedChange?.(groupId, collapsed),
    [onGroupCollapsedChange],
  );
  // Keyboard focus inside a member that a collapse hides moves to the group's card (#162).
  useIsomorphicLayoutEffect(() => {
    const groupId = focusedNodeId ? collapseMembership?.groupIdByNodeId.get(focusedNodeId) : null;
    if (!groupId) {
      return;
    }
    interaction.setFocusedNode(null);
    const frames = viewportRef.current?.querySelectorAll<HTMLElement>(
      "[data-slot='workflow-builder-group']",
    );
    Array.from(frames ?? [])
      .find((frame) => frame.dataset.groupId === groupId)
      ?.focus();
  }, [collapseMembership, focusedNodeId, interaction]);

  const changeNodeMinimized = React.useCallback(
    (nodeId: string, minimized: boolean) => {
      onNodesChange?.(nodes.map((node) => (node.id === nodeId ? { ...node, minimized } : node)));
    },
    [nodes, onNodesChange],
  );

  /** The visible part of the surface once it has a size, else the host's `canvasSize`. */
  const getVisibleSurfaceArea = (): GraphCanvasViewportArea | undefined => {
    const surface = surfaceRef.current;
    return surface && surface.clientWidth > 0 && surface.clientHeight > 0
      ? {
          width: surface.clientWidth,
          height: surface.clientHeight,
          scrollLeft: surface.scrollLeft,
          scrollTop: surface.scrollTop,
        }
      : canvasSize;
  };

  /**
   * Fits what the canvas draws: the visible nodes, group frames (a collapsed group by its card,
   * #162), wire ties and notes, centered in the visible surface within `minZoom` and `maxZoom`
   * (#206).
   */
  const fitView = () => {
    const area = getVisibleSurfaceArea();
    const bounds = area
      ? getGraphCanvasBoundsUnion([
          ...nodes.flatMap((node) => {
            const box = hiddenNodeIdSet.has(node.id) ? undefined : nodeBounds.get(node.id);
            return box ? [box] : [];
          }),
          ...groupBounds.map((group) => group.bounds),
          ...committedWireTies.flatMap((tie) => {
            const memberCount = tie.edgeIds.filter(
              (edgeId) => tieRoutes.get(edgeId)?.tieId === tie.id,
            ).length;
            return memberCount > 0 ? [getGraphCanvasWireTieBounds(tie, memberCount)] : [];
          }),
          // Notes (#218) by their full box, so fitting never crops one at the next detail level.
          ...committedAnnotations.flatMap((annotation) =>
            isGraphCanvasAnnotationHidden(annotation, hiddenNodeIdSet)
              ? []
              : [getGraphEditorAnnotationBounds(annotation)],
          ),
        ])
      : null;
    if (!area || !bounds) {
      interaction.commitViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }
    interaction.commitViewport(
      getGraphCanvasViewportForBounds(bounds, area, { minZoom, maxZoom, align: "center" }),
    );
  };

  const getVisibleGraphBounds = () => {
    const area = getVisibleSurfaceArea();
    return area
      ? getGraphCanvasVisibleGraphBounds({
          width: area.width,
          height: area.height,
          scrollLeft: area.scrollLeft ?? 0,
          scrollTop: area.scrollTop ?? 0,
          viewport: interaction.getViewport(),
        })
      : null;
  };
  const viewportControl = React.useRef({ zoomTo: commitZoom, fitView, getVisibleGraphBounds });
  viewportControl.current.zoomTo = commitZoom;
  viewportControl.current.fitView = fitView;
  viewportControl.current.getVisibleGraphBounds = getVisibleGraphBounds;
  React.useImperativeHandle(
    viewportControlRef,
    (): GraphCanvasViewportControl => ({
      zoomTo: (nextZoom) => viewportControl.current.zoomTo(nextZoom),
      fitView: () => viewportControl.current.fitView(),
      getVisibleBounds: () => viewportControl.current.getVisibleGraphBounds(),
    }),
    [],
  );

  /**
   * Focuses a found node (#161): selects it, keeps it rendered as the keyboard target and brings
   * it into view in the same event; selection and viewport are two changes a host composes in
   * call order (#208). DOM focus follows once the node has rendered. The document never changes.
   */
  const focusFoundNode = (nodeId: string, reveal = true) => {
    // A member of a collapsed group (#162): the group expands first, and the node is focused once
    // it renders. Read-only, or when the host takes no collapse changes, the card is focused.
    const hidingGroupId = collapseMembership?.groupIdByNodeId.get(nodeId);
    if (hidingGroupId && nodeBounds.has(nodeId) && !hostHiddenNodeIdSet.has(nodeId)) {
      if (reveal && !readOnly && onGroupCollapsedChange) {
        onGroupCollapsedChange(hidingGroupId, false);
        setPendingNodeReveal({ nodeId, membership: collapseMembership });
        return;
      }
      commitSelectionState({
        nodeIds: [],
        edgeIds: [],
        groupIds: [hidingGroupId],
        primary: { type: "group", id: hidingGroupId },
      });
      bringFoundNodeIntoView(nodeId);
      setPendingNodeFocus(nodeId);
      return;
    }
    if (!nodeBounds.has(nodeId) || hiddenNodeIdSet.has(nodeId)) {
      return;
    }
    interaction.setKeyboardTarget(nodeId);
    commitSelectionState({
      nodeIds: [nodeId],
      edgeIds: [],
      primary: { type: "node", id: nodeId },
    });
    bringFoundNodeIntoView(nodeId);
    setPendingNodeFocus(nodeId);
  };

  /** A node still inside a collapsed group (#162) is shown by its card. */
  const getFoundNodeCard = (nodeId: string) => {
    const hidingGroupId = collapseMembership?.groupIdByNodeId.get(nodeId);
    return hidingGroupId ? collapseProjection?.groupById.get(hidingGroupId) : undefined;
  };

  /**
   * Unless the node already sits inside the visible surface at a useful zoom, centers its full
   * bounds at `focusZoom` (or the current, closer zoom), zooming out as far as needed for it to
   * fit, within `minZoom` and `maxZoom`.
   */
  const bringFoundNodeIntoView = (nodeId: string) => {
    const bounds = getFoundNodeCard(nodeId)?.bounds ?? nodeBounds.get(nodeId);
    if (bounds) {
      bringFoundBoundsIntoView(bounds);
    }
  };

  /**
   * Focuses a found note (#218): brings its box into view and moves DOM focus to it once it has
   * rendered (it is pinned while focused). A note on a node inside a collapsed group reveals that
   * node instead, and the note returns with it. The document and the selection never change.
   */
  const focusFoundAnnotation = (annotationId: string) => {
    const annotation = committedAnnotations.find((candidate) => candidate.id === annotationId);
    if (!annotation) {
      return;
    }
    const target = annotation.attachedTo;
    if (target?.type === "node" && hiddenNodeIdSet.has(target.id)) {
      focusFoundNode(target.id);
      return;
    }
    bringFoundBoundsIntoView(getGraphEditorAnnotationBounds(annotation));
    setFocusedAnnotationId(annotation.id);
    setPendingAnnotationFocus(annotation.id);
  };

  const bringFoundBoundsIntoView = (bounds: GraphEditorBounds) => {
    const area = getVisibleSurfaceArea();
    if (area) {
      const viewport = interaction.getViewport();
      const next = getGraphCanvasViewportForBounds(bounds, area, {
        minZoom,
        maxZoom,
        padding: graphCanvasFocusPadding,
        zoom: Math.max(viewport.zoom, finderOptions.focusZoom),
        align: "center",
      });
      if (
        next.zoom !== viewport.zoom ||
        !isGraphCanvasBoundsInView(bounds, viewport, area, graphCanvasFocusPadding)
      ) {
        interaction.commitViewport(next);
      }
    }
  };

  /**
   * Moves DOM focus to the found node (or its card), so it draws in full detail and the keyboard
   * continues from it.
   */
  const focusFoundNodeElement = (nodeId: string) => {
    const card = getFoundNodeCard(nodeId);
    if (card) {
      [
        ...(viewportRef.current?.querySelectorAll<HTMLElement>(
          "[data-slot='workflow-builder-group']",
        ) ?? []),
      ]
        .find((element) => element.dataset.groupId === card.groupId)
        ?.focus({ preventScroll: true });
      return;
    }
    const nodeElement = [
      ...(viewportRef.current?.querySelectorAll<HTMLElement>(
        "[data-slot='workflow-builder-node']",
      ) ?? []),
    ].find((element) => element.dataset.nodeId === nodeId);
    (
      nodeElement?.querySelector<HTMLElement>("[data-slot='workflow-node-select']") ?? nodeElement
    )?.focus({ preventScroll: true });
  };
  const focusFoundNodeElementRef = React.useRef(focusFoundNodeElement);
  focusFoundNodeElementRef.current = focusFoundNodeElement;

  /** Opens the node finder, or moves focus back into it when it is already open. */
  const openFinder = () => {
    if (finderOpen) {
      surfaceRef.current
        ?.querySelector<HTMLElement>("[data-slot='workflow-builder-node-finder-input']")
        ?.focus({ preventScroll: true });
      return;
    }
    setFinderOpen(true);
  };

  const chooseFoundNode = (result: GraphEditorNodeSearchResult) => {
    setFinderOpen(false);
    if (result.kind === "annotation") {
      focusFoundAnnotation(result.nodeId);
      return;
    }
    focusFoundNode(result.nodeId);
  };

  // A found note receives DOM focus once it has rendered (#218).
  const [pendingAnnotationFocus, setPendingAnnotationFocus] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!pendingAnnotationFocus) {
      return;
    }
    setPendingAnnotationFocus(null);
    [
      ...(viewportRef.current?.querySelectorAll<HTMLElement>(
        "[data-slot='workflow-builder-annotation']",
      ) ?? []),
    ]
      .find((element) => element.dataset.annotationId === pendingAnnotationFocus)
      ?.querySelector<HTMLElement>("[data-slot='workflow-builder-annotation-body']")
      ?.focus({ preventScroll: true });
  }, [pendingAnnotationFocus]);

  const closeFinder = (returnFocusTo: Element | null) => {
    setFinderOpen(false);
    const target =
      returnFocusTo instanceof HTMLElement &&
      returnFocusTo.isConnected &&
      returnFocusTo !== returnFocusTo.ownerDocument.body
        ? returnFocusTo
        : surfaceRef.current;
    target?.focus({ preventScroll: true });
  };

  // Once the host has expanded the group, the revealed node is selected and focused; if the group
  // stayed collapsed, its card is.
  const focusFoundNodeRef = React.useRef(focusFoundNode);
  focusFoundNodeRef.current = focusFoundNode;
  React.useEffect(() => {
    if (!pendingNodeReveal || pendingNodeReveal.membership === collapseMembership) {
      return;
    }
    setPendingNodeReveal(null);
    focusFoundNodeRef.current(pendingNodeReveal.nodeId, false);
  }, [collapseMembership, pendingNodeReveal]);

  // The found node is pinned as the keyboard target, so it has rendered by now.
  React.useEffect(() => {
    if (!pendingNodeFocus) {
      return;
    }
    setPendingNodeFocus(null);
    focusFoundNodeElementRef.current(pendingNodeFocus);
  }, [pendingNodeFocus]);

  /** The toolbar's trace buttons (#161): trace the selected nodes, or clear with `null`. */
  const traceSelectedNodes = (direction: GraphEditorDependencyDirection | null) => {
    changeDependencyTrace(
      direction && currentSelectedNodeIds.length > 0
        ? { nodeIds: [...currentSelectedNodeIds], direction }
        : null,
    );
  };

  /** Selects the nearest node in `direction` through the retained spatial index. */
  const navigateKeyboardSelection = (direction: GraphCanvasKeyboardDirection) => {
    const nextNode = getNextGraphCanvasNodeSelection(
      nodes,
      currentSelectedNodeId,
      direction,
      layoutOptions,
      hiddenNodeIdSet,
      nodeIndex,
      nodeById,
      workRef.current,
    );
    if (!nextNode) {
      return false;
    }
    interaction.setKeyboardTarget(nextNode.id);
    commitSelectionState({
      nodeIds: [nextNode.id],
      edgeIds: [],
      primary: { type: "node", id: nextNode.id },
    });
    return true;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Consumer content inside a node (body, title, port or minimized content) owns its keys, like
    // an editable field: Delete or Shift+Arrow on a body button never deletes or moves the node.
    // An overlay the canvas opened, such as a node menu, owns its keys too (#214).
    if (
      isGraphCanvasEditableTarget(event.target) ||
      isGraphNodeContentTarget(event.target) ||
      isGraphCanvasOverlayTarget(event.target, event.currentTarget)
    ) {
      return;
    }

    const shouldCancel = isCancelKeyboardEvent
      ? isCancelKeyboardEvent(event)
      : event.key === "Escape";
    if (shouldCancel) {
      event.preventDefault();
      const { pending, drag } = interaction.getState().connection;
      if (pending || drag?.type === "new") {
        onConnectionCancel?.();
      }
      interaction.cancelGestures();
      // A node drag survives Escape and keeps its capture; any other gesture is gone.
      if (!interaction.getState().nodeDrag) {
        releaseGraphCanvasGestureCapture(gestureCaptureRef);
      }
      if (wireTieMode) {
        onWireTieModeChange?.(false);
      }
      clearConnectionRejection();
      // A dependency trace is cleared first; the selection stays for the next Escape (#161).
      if (traceActive) {
        changeDependencyTrace(null);
        return;
      }
      commitSelectionState(clearGraphEditorSelection());
      return;
    }

    // Canvas chrome (the trace bar's buttons) keeps arrows and Delete to itself.
    if (isGraphCanvasChromeTarget(event.target)) {
      return;
    }

    // Ctrl/Cmd+F opens the node finder (#161).
    if (
      finderOptions.enabled &&
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === "f"
    ) {
      event.preventDefault();
      openFinder();
      return;
    }

    const configuredNavigationDirection = getKeyboardNavigationDirection?.(event) ?? null;
    if (configuredNavigationDirection) {
      event.preventDefault();
      navigateKeyboardSelection(configuredNavigationDirection);
      return;
    }

    const keyboardDirection = getGraphCanvasKeyboardDirection(event.key);

    if (keyboardDirection) {
      if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();

        if (readOnly) {
          return;
        }

        const distance = event.altKey ? 1 : 10;
        const delta = getGraphCanvasKeyboardNudgeDelta(keyboardDirection, distance);
        // Selected groups move with their members, collapsed ones included (#162).
        const nextNodes = nudgeGraphCanvasNodes(
          nodes,
          getGraphCanvasNudgeNodeIds(currentSelection, groups, collapseMembership),
          delta,
          collapseMembership ? new Set(hiddenNodeIds ?? []) : hiddenNodeIdSet,
        );

        if (nextNodes !== nodes) {
          onNodesChange?.(nextNodes);
          onNodesChangeEnd?.(nextNodes);
        }
        return;
      }

      if (
        !getKeyboardNavigationDirection &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        if (navigateKeyboardSelection(keyboardDirection)) {
          event.preventDefault();
        }
        return;
      }
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSelection();
    }
  };

  const handleStartConnection = React.useCallback(
    (sourceNodeId: string, sourcePortId: string) => {
      if (suppressNextPortClickRef.current) {
        suppressNextPortClickRef.current = false;
        return;
      }
      const nextConnection = { sourceNodeId, sourcePortId };
      if (
        pendingConnection?.sourceNodeId === sourceNodeId &&
        pendingConnection.sourcePortId === sourcePortId
      ) {
        return;
      }
      clearConnectionRejection();
      interaction.setPendingConnection(nextConnection);
      onConnectionStart?.(nextConnection);
    },
    [clearConnectionRejection, interaction, onConnectionStart, pendingConnection],
  );

  const handleInputPointerUp = React.useCallback(
    (_event: React.PointerEvent<HTMLButtonElement>, nodeId: string, portId: string) => {
      completeConnectionDragOnPort("input", nodeId, portId);
    },
    [completeConnectionDragOnPort],
  );

  const handleOutputPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, nodeId: string, portId: string) => {
      if (readOnly || (event.button !== 0 && event.button !== undefined)) {
        return;
      }
      // The output keeps the capture until the drag leaves the click tolerance, so a tap still
      // clicks it (click-to-connect); then the surface takes over. A drop resolves the input under
      // the release point (`completeConnectionDragFromPointer`), wherever the capture is.
      captureGraphCanvasGesturePointer(
        gestureCaptureRef,
        event,
        event.target instanceof Element ? event.target : event.currentTarget,
        true,
      );
      const pointerPoint = getGraphCanvasPointerPoint(
        event,
        viewportRef.current,
        interaction.getViewport().zoom,
      );
      const nextConnection = { sourceNodeId: nodeId, sourcePortId: portId };
      onConnectionStart?.(nextConnection);
      clearConnectionRejection();
      interaction.beginConnectionDrag(
        {
          type: "new",
          sourceNodeId: nodeId,
          sourcePortId: portId,
          startPoint: pointerPoint,
          pointerPoint,
          started: true,
        },
        nextConnection,
      );
    },
    [clearConnectionRejection, interaction, onConnectionStart, readOnly],
  );

  const handleOutputPointerUp = React.useCallback(
    (_event: React.PointerEvent<HTMLButtonElement>, nodeId: string, portId: string) => {
      completeConnectionDragOnPort("output", nodeId, portId);
    },
    [completeConnectionDragOnPort],
  );

  React.useEffect(() => {
    if (measurePorts !== "dom") {
      setPortPoints((currentPortPoints) =>
        Object.keys(currentPortPoints).length === 0 ? currentPortPoints : {},
      );
      return;
    }

    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const measuredPortPoints = measureGraphCanvasPortPoints(viewport, currentZoom, workRef.current);

    if (Object.keys(measuredPortPoints).length === 0) {
      setPortPoints((currentPortPoints) =>
        Object.keys(currentPortPoints).length === 0 ? currentPortPoints : {},
      );
      return;
    }

    setPortPoints((currentPortPoints) =>
      graphCanvasPortPointMapsAreEqual(currentPortPoints, measuredPortPoints)
        ? currentPortPoints
        : measuredPortPoints,
    );
  }, [connectionDrag, currentZoom, edges, measurePorts, nodes, pendingConnection, renderedNodeIds]);

  const edgeOverview = canvasDetailLevel === "overview";

  return (
    <div
      data-slot="workflow-builder"
      data-read-only={readOnly ? "true" : undefined}
      className={cn("space-y-3", className)}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {/* Outside the surface, so presses in the (portaled) menu never reach canvas gestures. First,
          so its zero-size anchor never takes part in the stacked layout. */}
      {contextMenu &&
      (contextMenu.kind === "edge" ? getEdgeMenuItems : getGroupMenuItems) !== undefined ? (
        <GraphCanvasContextMenu
          key={contextMenu.openId}
          menu={contextMenu}
          label={
            contextMenu.kind === "edge"
              ? (edgeMenuLabel ?? describeEdgeEndpoints(contextMenu.target, nodeById))
              : (groupMenuLabel ?? contextMenu.target.label)
          }
          onClose={closeContextMenu}
          restoreFocus={restoreContextMenuFocus}
        />
      ) : null}
      {showToolbar ? (
        <GraphCanvasToolbar
          zoom={currentZoom}
          minZoom={minZoom}
          maxZoom={maxZoom}
          detailLevel={resolvedSemanticZoom.enabled ? canvasDetailLevel : undefined}
          readOnly={readOnly}
          selectedLabel={currentSelectedGroupId ?? selectedNode?.label ?? selectedEdge?.id}
          toolbarLabel={toolbarLabel}
          onZoomChange={commitZoom}
          onFitView={fitView}
          onDeleteSelection={deleteSelection}
          onFindNode={finderOptions.enabled ? openFinder : undefined}
          dependencyTraceDirection={traceActive ? traceDirection : null}
          onTraceDependencies={traceSelectedNodes}
          canTraceDependencies={currentSelectedNodeIds.length > 0}
          onAddAnnotation={canEditAnnotations ? addAnnotation : undefined}
        />
      ) : null}
      <div
        ref={surfaceRef}
        data-slot="workflow-builder-surface"
        data-virtualized={renderPlan.culling ? "true" : undefined}
        data-detail-level={canvasDetailLevel}
        data-nodes-rendered={renderPlan.culling ? renderPlan.stats.nodesRendered : undefined}
        data-nodes-considered={renderPlan.culling ? renderPlan.stats.nodesConsidered : undefined}
        data-edges-rendered={
          edgeRenderPlan.culling ? edgeRenderPlan.stats.edgesRendered : undefined
        }
        data-edges-considered={
          edgeRenderPlan.culling ? edgeRenderPlan.stats.edgesConsidered : undefined
        }
        tabIndex={0}
        data-wire-tie-mode={canEditWireTies && wireTieMode ? "true" : undefined}
        className={cn(
          "relative overflow-auto rounded-md border bg-editor-canvas",
          showGrid && graphCanvasGridClassName,
          // Touch action (#179): where a one-finger drag on the empty canvas is a canvas gesture
          // (pan, marquee or tie stroke), the browser must not take it for native scrolling. A
          // read-only canvas, or one with neither pan nor marquee, leaves touch to the browser,
          // like the node drag surfaces do (#171).
          surfaceOwnsTouch && "touch-none",
          canEditWireTies && wireTieMode && "cursor-crosshair select-none",
        )}
        style={{ height: typeof surfaceHeight === "number" ? `${surfaceHeight}px` : surfaceHeight }}
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handleSurfaceRelease}
        // Gestures capture their pointer, so leaving the surface never ends one (#178). A pointer
        // the browser takes over, or a lost capture, ends it without a release.
        onPointerCancel={handleSurfaceGestureAbort}
        onLostPointerCapture={handleLostPointerCapture}
        onScroll={
          cullingEligible
            ? (event) => {
                const surface = event.currentTarget;
                setSurfaceArea((current) =>
                  current.scrollLeft === surface.scrollLeft &&
                  current.scrollTop === surface.scrollTop
                    ? current
                    : { ...current, scrollLeft: surface.scrollLeft, scrollTop: surface.scrollTop },
                );
              }
            : undefined
        }
        // Mouse events drive the canvas only where pointer events never arrive; `acceptsInput`
        // refuses the compatibility mouse events that follow a pointer press.
        onMouseDown={handleSurfacePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handleSurfaceRelease}
        onMouseLeave={handleSurfaceGestureAbort}
        onDragOver={edgeDropEnabled ? handleSurfaceDragOver : undefined}
        onDragLeave={edgeDropEnabled ? handleSurfaceDragLeave : undefined}
        onDrop={edgeDropEnabled ? handleSurfaceDrop : undefined}
      >
        {/* Mounted up front, so assistive technology announces each rejection as it is inserted.
            It sticks to the visible top-left corner and takes no layout space. */}
        {showConnectionRejectionStatus ? (
          <div
            data-slot="workflow-builder-connection-status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="pointer-events-none sticky top-3 left-3 z-20 h-0 w-0 overflow-visible"
          >
            {connectionRejection ? (
              <p
                key={connectionRejection.id}
                data-slot="workflow-builder-connection-rejection"
                data-reason={connectionRejection.rejection.validity.reason ?? "rejected"}
                data-operation={connectionRejection.rejection.operation}
                data-input={connectionRejection.rejection.input}
                className="absolute top-0 left-0 m-0 w-max max-w-[min(36rem,80vw)] rounded-md border border-l-4 border-destructive bg-background px-3 py-1.5 text-xs text-foreground shadow-sm"
              >
                {connectionRejection.rejection.message}
              </p>
            ) : null}
          </div>
        ) : null}
        {onWireTiesChange ? (
          <div
            data-slot="workflow-builder-wire-tie-status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          >
            {wireTieStatus ? <span key={wireTieStatus.id}>{wireTieStatus.message}</span> : null}
          </div>
        ) : null}
        {canEditAnnotations ? (
          <div
            data-slot="workflow-builder-annotation-status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          >
            {annotationStatus ? (
              <span key={annotationStatus.id}>{annotationStatus.message}</span>
            ) : null}
          </div>
        ) : null}
        {edgeDropEnabled ? <GraphCanvasEdgeDropStatus controller={interaction} /> : null}
        {traceResult ? (
          <GraphCanvasDependencyTraceBar
            className="absolute top-3 left-3 z-30"
            description={traceDescription}
            direction={traceDirection}
            onDirectionChange={(direction) =>
              changeDependencyTrace({ nodeIds: traceResult.rootNodeIds, direction })
            }
            onClear={() => {
              changeDependencyTrace(null);
              surfaceRef.current?.focus({ preventScroll: true });
            }}
          />
        ) : null}
        {finderOpen ? (
          <GraphCanvasNodeFinder
            className="absolute top-3 right-3 z-30"
            search={searchNodes}
            onChoose={chooseFoundNode}
            onClose={closeFinder}
          />
        ) : null}
        {showGrid ? <GraphCanvasGridSync controller={interaction} surfaceRef={surfaceRef} /> : null}
        <GraphCanvasViewportLayer
          ref={viewportRef}
          controller={interaction}
          canvasSize={canvasSize}
          data-slot="workflow-builder-viewport"
          onFocus={(event) => {
            const nodeId = (event.target as HTMLElement).closest<HTMLElement>(
              "[data-slot='workflow-builder-node']",
            )?.dataset.nodeId;
            interaction.setFocusedNode(nodeId ?? null);
          }}
          onBlur={(event) => {
            const next = event.relatedTarget as HTMLElement | null;
            if (!next || !event.currentTarget.contains(next)) {
              interaction.setFocusedNode(null);
            }
          }}
          className="relative min-h-[52rem] min-w-[72rem] origin-top-left"
        >
          {renderedGroupBounds.map((group) => {
            const sourceGroup = groups.find((candidate) => candidate.id === group.groupId);
            const selected = currentSelectedGroupIds.includes(group.groupId);
            const card = collapseProjection?.groupById.get(group.groupId) ?? null;
            // Host group actions (#221): a trigger and frame gestures only when there are actions.
            const hasMenu =
              sourceGroup !== undefined && (getGroupMenuItems?.(sourceGroup).length ?? 0) > 0;
            return (
              <GraphCanvasGroupFrame
                key={group.groupId}
                groupId={group.groupId}
                label={sourceGroup?.label ?? group.groupId}
                bounds={group.bounds}
                collapsed={card}
                menu={
                  hasMenu
                    ? {
                        open:
                          contextMenu?.kind === "group" &&
                          contextMenu.open &&
                          contextMenu.target.id === group.groupId,
                        onOpen: (_trigger, input) =>
                          openGroupMenu(
                            sourceGroup,
                            getGroupMenuAnchor(group.groupId, input),
                            "trigger",
                          ),
                      }
                    : null
                }
                frameMenuHandlers={hasMenu ? getGroupFrameMenuHandlers(sourceGroup) : null}
                titleContent={
                  sourceGroup
                    ? renderGroupTitle?.({
                        group: sourceGroup,
                        collapsed: card !== null,
                        selected,
                        readOnly,
                      })
                    : undefined
                }
                // A collapsed card stands for its members on a dependency trace (#161).
                dependencyTrace={
                  card && traceResult
                    ? card.nodeIds.some((nodeId) => traceResult.nodes.has(nodeId))
                      ? "path"
                      : "dimmed"
                    : undefined
                }
                selected={selected}
                detailLevel={canvasDetailLevel}
                canToggle={!readOnly && onGroupCollapsedChange !== undefined}
                onToggle={toggleGroupCollapsed}
                onFramePointerDown={(event) => {
                  event.stopPropagation();
                  if (!acceptsPress(event)) {
                    return;
                  }
                  selectItem(
                    { type: "group", id: group.groupId },
                    getSelectionModeFromEvent(event),
                  );
                  if (hasMenu) {
                    // A touch held still opens the group menu (#221); moving first drags.
                    startMenuLongPress(event, (context) =>
                      openGroupMenu(sourceGroup, context, "frame"),
                    );
                  }
                  if (readOnly || (event.button !== 0 && event.button !== undefined)) {
                    return;
                  }
                  const firstNode = group.nodeIds.flatMap((nodeId) => {
                    const node = nodeById.get(nodeId);
                    return node ? [node] : [];
                  })[0];
                  if (!firstNode) {
                    return;
                  }
                  const pointer = getWorkflowPointer(event);
                  const originalPositions = Object.fromEntries(
                    group.nodeIds.flatMap((nodeId) => {
                      const dragNode = nodeById.get(nodeId);
                      return dragNode ? [[nodeId, { x: dragNode.x, y: dragNode.y }]] : [];
                    }),
                  ) as Record<string, GraphCanvasPoint>;
                  interaction.beginNodeDrag({
                    nodeId: firstNode.id,
                    nodeIds: orderedGraphCanvasNodeIds(nodes, group.nodeIds),
                    startX: pointer.x,
                    startY: pointer.y,
                    originalX: firstNode.x,
                    originalY: firstNode.y,
                    originalPositions,
                  });
                  captureGraphCanvasGesturePointer(
                    gestureCaptureRef,
                    event,
                    event.currentTarget,
                    true,
                  );
                }}
                onFrameKeyDown={(event) => {
                  if (hasMenu && handleGroupMenuKey(event, sourceGroup)) {
                    return;
                  }
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    selectItem({ type: "group", id: group.groupId });
                  }
                }}
              />
            );
          })}
          <svg
            data-slot="workflow-builder-edges"
            aria-label="Workflow connections"
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
          >
            {renderedEdges.map((edge) => {
              const geometry = getEdgeGeometry(edge.id);
              const line =
                geometry?.line ??
                getWorkflowEdgeLine(nodeById, edge, edgePortPoints, layoutOptions);
              const route = geometry?.route;
              // Other members of the revealed edge's tie step back so its route stands out.
              const dimmed =
                route !== undefined &&
                revealedEdgeId !== undefined &&
                revealedEdgeId !== edge.id &&
                getEdgeRoute(revealedEdgeId)?.tieId === route.tieId;
              const selected = edge.id === currentSelectedEdgeId;
              // Dependency trace (#161): edges on a traced path draw heavier, the rest fade.
              const edgeTrace = traceResult
                ? (traceResult.edges.get(edge.id) ?? "dimmed")
                : undefined;
              const traced = edgeTrace !== undefined && edgeTrace !== "dimmed";
              const showEndpointHandles = !readOnly && (selected || edge.id === hoveredEdgeId);
              const edgeStroke = getGraphCanvasEdgeStatusColor(edge.status) ?? edge.color;
              const sourcePoint =
                geometry?.sourcePoint ??
                getWorkflowEdgeEndpointPoint(
                  nodeById,
                  edge,
                  "source",
                  edgePortPoints,
                  layoutOptions,
                );
              const targetPoint =
                geometry?.targetPoint ??
                getWorkflowEdgeEndpointPoint(
                  nodeById,
                  edge,
                  "target",
                  edgePortPoints,
                  layoutOptions,
                );
              return (
                <g
                  key={edge.id}
                  onPointerEnter={() => interaction.setHoveredEdge(edge.id)}
                  onPointerLeave={() => interaction.clearHoveredEdge(edge.id)}
                >
                  <path
                    data-slot="workflow-builder-edge-hit"
                    data-edge-id={edge.id}
                    data-wire-tie-id={route?.tieId}
                    role="button"
                    tabIndex={0}
                    aria-label={`Connection ${edge.id}`}
                    aria-description={
                      [
                        route ? describeTiedEdge(edge, route.tieId, nodeById) : undefined,
                        describeGraphCanvasCollapsedEdge(edge, collapseProjection),
                      ]
                        .filter(Boolean)
                        .join(". ") || undefined
                    }
                    d={line.path}
                    className="pointer-events-auto cursor-pointer fill-none stroke-transparent"
                    strokeWidth={16}
                    onClick={(event) => selectEdge(edge, getSelectionModeFromEvent(event))}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      if (!readOnly) {
                        removeEdge(edge, "edge-double-click");
                      }
                    }}
                    onFocus={() => interaction.setFocusedEdge(edge.id)}
                    onBlur={() => interaction.clearFocusedEdge(edge.id)}
                    {...getEdgeMenuHandlers(edge)}
                    onKeyDown={(event) => {
                      if (handleEdgeMenuKey(event, edge)) {
                        return;
                      }
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        // Shift/Ctrl+Enter extend or toggle, so edges multi-select by keyboard.
                        selectEdge(edge, getSelectionModeFromEvent(event));
                      }
                    }}
                  />
                  <path
                    data-slot="workflow-builder-edge"
                    data-status={edge.status}
                    data-selected={selected ? "true" : undefined}
                    data-wire-tie-id={route?.tieId}
                    data-dimmed={dimmed ? "true" : undefined}
                    data-dependency-trace={edgeTrace}
                    d={line.path}
                    className={cn(
                      "fill-none stroke-muted-foreground/80",
                      traced && "stroke-foreground",
                      // At overview an edge keeps a readable on-screen stroke (#160).
                      edgeOverview &&
                        (traced
                          ? "[stroke-width:max(4px,calc(4px/var(--graph-canvas-zoom,1)))]"
                          : selected
                            ? "[stroke-width:max(3px,calc(3px/var(--graph-canvas-zoom,1)))]"
                            : "[stroke-width:max(2px,calc(2px/var(--graph-canvas-zoom,1)))]"),
                      selected && "stroke-primary",
                      edge.status === "error" && "stroke-destructive",
                      edge.status === "success" && "stroke-success",
                      edge.status === "running" && "stroke-info",
                      dimmed && "opacity-40",
                      edgeTrace === "dimmed" && "opacity-20",
                    )}
                    strokeWidth={traced ? 4 : selected ? 3 : 2}
                    stroke={edgeStroke}
                    // Inline, so a consumer color beats the default and selected stroke classes.
                    style={edgeStroke ? { stroke: edgeStroke } : undefined}
                  />
                  {showEndpointHandles ? (
                    <>
                      {/* A hidden member's port is not rewired from a collapsed card (#162). */}
                      {collapseMembership?.hiddenNodeIds.has(edge.sourceNodeId) ? null : (
                        <GraphCanvasEdgeHandle
                          label={`Rewire source for connection ${edge.id}`}
                          point={sourcePoint}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            selectEdge(edge);
                            const pointerPoint = getGraphCanvasPointerPoint(
                              event,
                              viewportRef.current,
                              currentZoom,
                            );
                            clearConnectionRejection();
                            interaction.beginConnectionDrag({
                              type: "rewire-source",
                              edge,
                              startPoint: pointerPoint,
                              pointerPoint,
                            });
                            captureGraphCanvasGesturePointer(
                              gestureCaptureRef,
                              event,
                              surfaceRef.current,
                            );
                          }}
                        />
                      )}
                      {collapseMembership?.hiddenNodeIds.has(edge.targetNodeId) ? null : (
                        <GraphCanvasEdgeHandle
                          label={`Rewire target for connection ${edge.id}`}
                          point={targetPoint}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            selectEdge(edge);
                            const pointerPoint = getGraphCanvasPointerPoint(
                              event,
                              viewportRef.current,
                              currentZoom,
                            );
                            clearConnectionRejection();
                            interaction.beginConnectionDrag({
                              type: "rewire-target",
                              edge,
                              startPoint: pointerPoint,
                              pointerPoint,
                            });
                            captureGraphCanvasGesturePointer(
                              gestureCaptureRef,
                              event,
                              surfaceRef.current,
                            );
                          }}
                        />
                      )}
                    </>
                  ) : null}
                </g>
              );
            })}
            <GraphCanvasConnectionPreview
              controller={interaction}
              nodeById={nodeById}
              portPoints={edgePortPoints}
              layoutOptions={layoutOptions}
            />
            {edgeDropEnabled ? (
              <GraphCanvasEdgeDropPreview
                controller={interaction}
                getEdgeGeometry={getEdgeGeometry}
                nodeById={nodeById}
                portPoints={edgePortPoints}
                layoutOptions={layoutOptions}
              />
            ) : null}
            {canEditWireTies ? (
              <GraphCanvasWireTieStrokePreview
                controller={interaction}
                getCrossingCount={(stroke) =>
                  planGraphCanvasWireTieFromStroke(stroke, getWireTieStrokeCandidates())?.edgeIds
                    .length ?? 0
                }
              />
            ) : null}
          </svg>
          {renderedNodes.map((node) => (
            <GraphCanvasNode
              key={node.id}
              node={node}
              selected={currentSelectedNodeIds.includes(node.id)}
              hidden={hiddenNodeIdSet.has(node.id)}
              layer={getGraphCanvasNodeLayer(nodeLayerIndex, node.id, currentSelectedNodeId)}
              readOnly={readOnly}
              pendingConnection={pendingConnection}
              inputsConnectable={
                connectionDrag?.type === "new" || connectionDrag?.type === "rewire-target"
              }
              showPortColumnHeaders={showPortColumnHeaders}
              showNodeCategory={showNodeCategory}
              getNodeWidth={getNodeWidth}
              renderNodeBody={renderNodeBody}
              getNodeBodyHeight={getNodeBodyHeight}
              renderMinimizedNodeContent={renderMinimizedNodeContent}
              renderPortContent={renderPortContent}
              getNodeMenuItems={getNodeMenuItems}
              nodeMenuLabel={nodeMenuLabel}
              renderNodeTitle={renderNodeTitle}
              renderNodeActions={renderNodeActions}
              connectionTargets={connectionTargets.get(node.id)}
              detailLevel={nodeDetailLevels.get(node.id) ?? canvasDetailLevel}
              dependencyTrace={
                traceResult ? (traceResult.nodes.get(node.id) ?? "dimmed") : undefined
              }
              onNodeSelect={selectNodeFromKeyboard}
              onNodeMinimizedChange={onNodesChange ? changeNodeMinimized : undefined}
              onStartConnection={handleStartConnection}
              onCompleteConnection={completeConnection}
              onInputPointerUp={handleInputPointerUp}
              onOutputPointerDown={handleOutputPointerDown}
              onOutputPointerUp={handleOutputPointerUp}
              onNodePointerDown={handleNodePointerDown}
            />
          ))}
          {renderedWireTies.map(({ tie, memberIds }) => {
            const position =
              tie.id === draggedTieId && draggedTiePosition ? draggedTiePosition : tie;
            return (
              <GraphCanvasWireTieHandle
                key={tie.id}
                tieId={tie.id}
                x={position.x}
                y={position.y}
                memberCount={memberIds.length}
                memberLabels={memberIds.map((edgeId) => {
                  const edge = tiedEdgeById.get(edgeId);
                  return edge ? describeEdgeEndpoints(edge, nodeById) : edgeId;
                })}
                dragging={tie.id === draggedTieId && draggedTiePosition !== null}
                dimmed={
                  traceResult !== null && !memberIds.some((edgeId) => traceResult.edges.has(edgeId))
                }
                editable={canEditWireTies}
                zIndex={nodeLayerIndex.size + 2}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  event.currentTarget.focus({ preventScroll: true });
                  if (!canEditWireTies || (event.button !== 0 && event.button !== undefined)) {
                    return;
                  }
                  interaction.beginWireTieDrag(tie.id, getWorkflowPointer(event), {
                    x: tie.x,
                    y: tie.y,
                  });
                  captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
                }}
                onMove={(dx, dy) =>
                  commitWireTieChange({ type: "move", tieId: tie.id, x: tie.x + dx, y: tie.y + dy })
                }
                onRemove={() => {
                  if (commitWireTieChange({ type: "remove", tieIds: [tie.id] })) {
                    announceWireTie("Removed wire tie; its connections are unchanged.");
                    surfaceRef.current?.focus({ preventScroll: true });
                  }
                }}
              />
            );
          })}
          {renderedAnnotations.length > 0 ? (
            <GraphCanvasAnnotationLayer
              controller={interaction}
              annotations={renderedAnnotations}
              editable={canEditAnnotations}
              iconOnly={annotationsIconOnly}
              editingId={currentEditingAnnotationId}
              zIndex={nodeLayerIndex.size + 1}
              isDimmed={
                traceResult
                  ? (annotation) =>
                      annotation.attachedTo?.type !== "node" ||
                      !traceResult.nodes.has(annotation.attachedTo.id)
                  : undefined
              }
              describeTarget={describeAnnotationTarget}
              getAttachCandidates={getAnnotationAttachCandidates}
              onEditingChange={setEditingAnnotation}
              onFocusChange={setFocusedAnnotationId}
              onPointerDown={(annotation, mode, event) => {
                interaction.beginAnnotationDrag(annotation.id, mode, getWorkflowPointer(event), {
                  x: annotation.x,
                  y: annotation.y,
                  width: annotation.width,
                  height: annotation.height,
                });
                captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
              }}
              onChange={(change) => {
                const committed = commitAnnotationChange(change);
                if (committed && change.type === "attach") {
                  const label = change.target ? describeAnnotationTarget(change.target) : undefined;
                  announceAnnotation(
                    change.target
                      ? `Note attached to ${label ?? change.target.id}.`
                      : "Note detached.",
                  );
                }
                return committed;
              }}
              onRemove={removeAnnotation}
            />
          ) : null}
          {revealedEdge ? (
            <GraphCanvasWireTieReveal
              edge={revealedEdge}
              geometry={getEdgeGeometry(revealedEdge.id)}
              nodeById={nodeById}
              zIndex={nodeLayerIndex.size + 3}
            />
          ) : null}
          <GraphCanvasMarqueeOverlay controller={interaction} zIndex={nodeLayerIndex.size + 2} />
          <GraphCanvasConnectionRejectionHint
            controller={interaction}
            describe={describeConnectionDragRejection}
            zIndex={nodeLayerIndex.size + 3}
          />
          {edgeDropEnabled ? (
            <GraphCanvasEdgeDropHint controller={interaction} zIndex={nodeLayerIndex.size + 3} />
          ) : null}
        </GraphCanvasViewportLayer>
        {renderPlan.culling ? (
          <div
            role="status"
            aria-live="polite"
            data-slot="workflow-builder-render-status"
            className="pointer-events-none absolute bottom-3 left-3 rounded bg-background/80 px-2 py-0.5 text-xs text-muted-foreground"
          >
            {`Showing ${renderPlan.stats.nodesRendered.toLocaleString("en-US")} of ${renderPlan.stats.totalNodes.toLocaleString("en-US")} nodes`}
          </div>
        ) : null}
        {showMiniMap ? (
          <GraphCanvasMiniMap
            nodes={miniMapNodes}
            edges={visibleEdges}
            collapsedGroups={collapseProjection?.groups}
            selectedGroupIds={currentSelectedGroupIds}
            selectedNodeId={currentSelectedNodeId}
            showPortColumnHeaders={showPortColumnHeaders}
            getNodeWidth={getNodeWidth}
            layoutOptions={layoutOptions}
            className="absolute right-3 bottom-3"
          />
        ) : null}
      </div>
    </div>
  );
}

function isGraphCanvasSelectionItemSelected(
  selection: GraphEditorSelectionState,
  item: GraphEditorSelectionItem,
) {
  const ids =
    item.type === "node"
      ? selection.nodeIds
      : item.type === "edge"
        ? selection.edgeIds
        : (selection.groupIds ?? []);
  return ids.includes(item.id);
}

/** How a boundary Edge meets collapsed groups (#162), for its accessible description. */
function describeGraphCanvasCollapsedEdge(
  edge: GraphCanvasEdge,
  projection: GraphEditorGroupCollapseProjection | null,
): string | undefined {
  if (!projection) {
    return undefined;
  }
  const label = (nodeId: string) => {
    const groupId = projection.groupIdByNodeId.get(nodeId);
    return groupId ? (projection.groupById.get(groupId)?.label ?? groupId) : null;
  };
  const source = label(edge.sourceNodeId);
  const target = label(edge.targetNodeId);
  const parts = [
    source ? `From collapsed group ${source}` : null,
    target ? `${source ? "into" : "Into"} collapsed group ${target}` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : undefined;
}

function countGraphCanvasSelectionItems(selection: GraphEditorSelectionState) {
  return selection.nodeIds.length + selection.edgeIds.length + (selection.groupIds?.length ?? 0);
}

/**
 * The nodes a keyboard nudge moves: selected nodes and the members of selected groups, so a
 * selected group, expanded or collapsed (#162), moves as a whole. A selected hidden member moves
 * its collapsed group.
 */
function getGraphCanvasNudgeNodeIds(
  selection: GraphEditorSelectionState,
  groups: readonly GraphCanvasGroup[],
  membership: Parameters<typeof foldGraphEditorSelectionIntoCollapsedGroups>[1] | null,
): readonly string[] {
  const actionable = membership
    ? foldGraphEditorSelectionIntoCollapsedGroups(selection, membership)
    : selection;
  const groupIds = new Set(actionable.groupIds ?? []);
  if (groupIds.size === 0) {
    return actionable.nodeIds;
  }
  const nodeIds = new Set(actionable.nodeIds);
  for (const group of groups) {
    if (groupIds.has(group.id)) {
      group.nodeIds.forEach((nodeId) => nodeIds.add(nodeId));
    }
  }
  return [...nodeIds];
}

/**
 * The nodes a press on `nodeId` drags. When the selection covers the pressed node, the drag moves
 * everything the selection covers: each selected node with its drag group, and the members of each
 * selected group. Otherwise it moves the pressed node with its drag group.
 */
function getGraphCanvasSelectionDragNodeIds(
  selection: GraphEditorSelectionState,
  nodeId: string,
  groups: readonly GraphCanvasGroup[],
  getNodeDragGroupIds: ((nodeId: string) => readonly string[]) | undefined,
): string[] {
  const covered = new Set<string>();
  for (const selectedNodeId of selection.nodeIds) {
    for (const id of getNodeDragGroupIds?.(selectedNodeId) ?? [selectedNodeId]) covered.add(id);
  }
  for (const groupId of selection.groupIds ?? []) {
    for (const id of groups.find((group) => group.id === groupId)?.nodeIds ?? []) covered.add(id);
  }
  return covered.has(nodeId) ? [...covered] : [...(getNodeDragGroupIds?.(nodeId) ?? [nodeId])];
}

/**
 * A press on surface chrome rather than on the empty canvas: the surface's own scrollbars and the
 * minimap overview, the node finder and the dependency trace bar (#161). Such a press starts no
 * pan or marquee and is never an empty-canvas click.
 */
function isGraphCanvasSurfaceChromePress(
  event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
) {
  if (
    (event.target instanceof Element &&
      event.target.closest("[data-slot='workflow-builder-minimap']")) ||
    isGraphCanvasChromeTarget(event.target)
  ) {
    return true;
  }
  const surface = event.currentTarget;
  if (event.target !== surface || surface.clientWidth === 0 || surface.clientHeight === 0) {
    return false;
  }
  const rect = surface.getBoundingClientRect();
  return (
    event.clientX - rect.left - surface.clientLeft >= surface.clientWidth ||
    event.clientY - rect.top - surface.clientTop >= surface.clientHeight
  );
}

type GraphCanvasGestureCapture = {
  element: Element;
  pointerId: number;
  handOffFrom?: GraphCanvasPoint;
};

type GraphCanvasInputEvent = React.PointerEvent<Element> | React.MouseEvent<Element>;

/**
 * The attached end of a dropped drag: a new connection's source output, or the end of a rewired
 * Edge that is not being dragged (its source for a dragged target, its target for a dragged
 * source).
 */
function getGraphCanvasConnectionDropOrigin(
  drag: GraphCanvasConnectionDrag,
): Pick<GraphCanvasConnectionDrop, "operation" | "endpoint" | "edge"> {
  if (drag.type === "new") {
    return {
      operation: "create",
      endpoint: { nodeId: drag.sourceNodeId, portId: drag.sourcePortId, direction: "output" },
    };
  }
  const { edge } = drag;
  return {
    operation: "rewire",
    endpoint:
      drag.type === "rewire-target"
        ? { nodeId: edge.sourceNodeId, portId: edge.sourcePortId, direction: "output" }
        : { nodeId: edge.targetNodeId, portId: edge.targetPortId, direction: "input" },
    edge,
  };
}

const isGraphCanvasPointerEvent = (
  event: GraphCanvasInputEvent,
): event is React.PointerEvent<Element> =>
  "pointerId" in event && typeof event.pointerId === "number";

/** `mouse`, `pen` or `touch`; mouse events without pointer events count as `mouse`. */
const getGraphCanvasPointerType = (event: GraphCanvasInputEvent) =>
  (isGraphCanvasPointerEvent(event) && event.pointerType) || "mouse";

/**
 * Pointer capture keeps a gesture's moves, release and cancel on the canvas until the gesture
 * ends (#178, #185). They keep arriving when the pointer leaves the surface, and when something
 * renders under it, such as a host's context pad over a newly selected node. Gestures that start
 * on the empty surface or on a handle capture on the surface. A press on a node, group or port
 * captures on the pressed element and sets `handOff`: a tap then still clicks that element (the
 * title button, click-to-connect on a port), and once the pointer leaves the click tolerance the
 * surface takes over (see `handOffGraphCanvasGestureCapture`). Mouse events without pointer events
 * have nothing to capture. Returns whether the capture was taken.
 */
function captureGraphCanvasGesturePointer(
  captureRef: React.RefObject<GraphCanvasGestureCapture | null>,
  event: GraphCanvasInputEvent,
  element: Element | null,
  handOff = false,
) {
  if (
    !element ||
    !isGraphCanvasPointerEvent(event) ||
    typeof element.setPointerCapture !== "function"
  ) {
    return false;
  }
  try {
    element.setPointerCapture(event.pointerId);
  } catch {
    // Not an active pointer, such as a synthetic event: the gesture runs without capture.
    return false;
  }
  captureRef.current = {
    element,
    pointerId: event.pointerId,
    handOffFrom: handOff ? getWorkflowPointer(event) : undefined,
  };
  return true;
}

/**
 * Moves a pressed element's capture to the surface once the pointer leaves the click tolerance.
 * The surface outlives anything the gesture rerenders, and a drag released there never clicks the
 * element it started on (a connection drag never starts click-to-connect on its source port).
 */
function handOffGraphCanvasGestureCapture(
  captureRef: React.RefObject<GraphCanvasGestureCapture | null>,
  event: GraphCanvasInputEvent,
  surface: Element | null,
) {
  const capture = captureRef.current;
  if (
    !capture?.handOffFrom ||
    !isGraphCanvasPointerEvent(event) ||
    capture.pointerId !== event.pointerId ||
    !isBeyondClickTolerance(capture.handOffFrom, getWorkflowPointer(event))
  ) {
    return;
  }
  captureGraphCanvasGesturePointer(captureRef, event, surface);
}

/** Forgets the gesture's capture and, unless the pointer is already up, releases it. */
function releaseGraphCanvasGestureCapture(
  captureRef: React.RefObject<GraphCanvasGestureCapture | null>,
) {
  const capture = captureRef.current;
  captureRef.current = null;
  if (capture?.element.hasPointerCapture?.(capture.pointerId)) {
    capture.element.releasePointerCapture(capture.pointerId);
  }
}

/** Shared empty connection-target map, so idle renders pass every node the same `undefined`. */
const graphCanvasNoConnectionTargets: ReadonlyMap<string, GraphNodeConnectionTargets> = new Map();

/** Edge and group selectables for marquee selection; nodes come from the spatial index. */
function getGraphCanvasMarqueeEdgeAndGroupItems(
  visibleEdges: readonly GraphCanvasEdge[],
  groupBounds: ReturnType<typeof getGraphEditorGroupBounds>,
  /** The edge's endpoints, plus its tie slot when it is tied. */
  getPoints: (edge: GraphCanvasEdge) => readonly GraphCanvasPoint[],
) {
  const edgeItems = visibleEdges.map((edge) => {
    const points = getPoints(edge);
    const minX = Math.min(...points.map((point) => point.x));
    const minY = Math.min(...points.map((point) => point.y));
    const maxX = Math.max(...points.map((point) => point.x));
    const maxY = Math.max(...points.map((point) => point.y));
    return {
      type: "edge" as const,
      id: edge.id,
      bounds: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    };
  });
  return [
    ...edgeItems,
    ...groupBounds.map((group) => ({
      type: "group" as const,
      id: group.groupId,
      bounds: group.bounds,
    })),
  ];
}

/** "Node · Port" for one endpoint, falling back to ids for unknown nodes or ports. */
function describeGraphCanvasEndpoint(
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
  nodeId: string,
  portId: string,
  direction: "input" | "output",
) {
  const node = nodeById.get(nodeId);
  const ports = direction === "input" ? node?.inputs : node?.outputs;
  const port = ports?.find((candidate) => candidate.id === portId);
  return `${node?.label || nodeId} · ${port?.label || portId}`;
}

/** "Source · port → Target · port" for an edge. */
function describeEdgeEndpoints(
  edge: GraphCanvasEdge,
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
) {
  return `${describeGraphCanvasEndpoint(nodeById, edge.sourceNodeId, edge.sourcePortId, "output")} → ${describeGraphCanvasEndpoint(nodeById, edge.targetNodeId, edge.targetPortId, "input")}`;
}

/** Accessible description of a tied edge: its full endpoints and the tie routing it. */
function describeTiedEdge(
  edge: GraphCanvasEdge,
  tieId: string,
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
) {
  return `${describeEdgeEndpoints(edge, nodeById)}, routed through wire tie ${tieId}`;
}

/** The connection a drag would make if dropped on `nodeId`/`portId`. */
function getGraphCanvasDragConnection(
  drag: GraphCanvasConnectionDrag,
  nodeId: string,
  portId: string,
): GraphCanvasConnection {
  if (drag.type === "new") {
    return {
      sourceNodeId: drag.sourceNodeId,
      sourcePortId: drag.sourcePortId,
      targetNodeId: nodeId,
      targetPortId: portId,
    };
  }
  if (drag.type === "rewire-target") {
    return {
      sourceNodeId: drag.edge.sourceNodeId,
      sourcePortId: drag.edge.sourcePortId,
      targetNodeId: nodeId,
      targetPortId: portId,
    };
  }
  return {
    sourceNodeId: nodeId,
    sourcePortId: portId,
    targetNodeId: drag.edge.targetNodeId,
    targetPortId: drag.edge.targetPortId,
  };
}

/** Document order, with the primary selected node raised above every other node. */
function getGraphCanvasNodeLayer(
  layerIndex: ReadonlyMap<string, number>,
  nodeId: string,
  primaryNodeId: string | null | undefined,
) {
  return nodeId === primaryNodeId ? layerIndex.size + 1 : (layerIndex.get(nodeId) ?? 0);
}

function firstNodePosition(node: GraphCanvasNodeData) {
  return { x: node.x, y: node.y };
}
