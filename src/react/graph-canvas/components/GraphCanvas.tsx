"use client";

import { cn } from "@moritzbrantner/ui";

import * as React from "react";

import {
  type GraphEditorAnnotation,
  type GraphEditorDependencyDirection,
  type GraphEditorWireTie,
  normalizeGraphEditorSelection,
} from "../../../core";
import { getGraphCanvasConnectionValidity } from "../connections";
import { describeEdgeEndpoints } from "../edge-presentation";
import { useGraphCanvasAnnotations } from "../hooks/useGraphCanvasAnnotations";
import { useGraphCanvasConnectionGesture } from "../hooks/useGraphCanvasConnectionGesture";
import { useGraphCanvasConnections } from "../hooks/useGraphCanvasConnections";
import { useGraphCanvasContextMenus } from "../hooks/useGraphCanvasContextMenus";
import { useGraphCanvasDeleteSelection } from "../hooks/useGraphCanvasDeleteSelection";
import { useGraphCanvasDependencyTrace } from "../hooks/useGraphCanvasDependencyTrace";
import {
  useGraphCanvasDetailLevel,
  useGraphCanvasNodeDetailLevels,
} from "../hooks/useGraphCanvasDetailLevel";
import { useGraphCanvasEdgeDrop } from "../hooks/useGraphCanvasEdgeDrop";
import { useGraphCanvasEdgeScene } from "../hooks/useGraphCanvasEdgeScene";
import { useGraphCanvasGestures } from "../hooks/useGraphCanvasGestures";
import { useGraphCanvasInteractionSelector } from "../hooks/useGraphCanvasInteractionSelector";
import {
  type GraphCanvasKeyboardProps,
  useGraphCanvasKeyboard,
} from "../hooks/useGraphCanvasKeyboard";
import { useGraphCanvasNodeFinder } from "../hooks/useGraphCanvasNodeFinder";
import { useGraphCanvasNodeScene } from "../hooks/useGraphCanvasNodeScene";
import { useGraphCanvasRuntime } from "../hooks/useGraphCanvasRuntime";
import {
  useGraphCanvasControlledSelection,
  useGraphCanvasSelection,
} from "../hooks/useGraphCanvasSelection";
import { useGraphCanvasViewportCommands } from "../hooks/useGraphCanvasViewportCommands";
import { useGraphCanvasWireTies } from "../hooks/useGraphCanvasWireTies";
import { useIsomorphicLayoutEffect } from "../hooks/useIsomorphicLayoutEffect";
import {
  getGraphCanvasConnectionDragStructure,
  graphCanvasConnectionDragStructuresEqual,
} from "../interaction-controller";
import { getGraphCanvasPrimarySelection } from "../selection";
import type { GraphCanvasProps } from "../types";
import { planGraphCanvasWireTieFromStroke } from "../wire-ties";
import { GraphCanvasAnnotationLayer } from "./GraphCanvasAnnotations";
import { GraphCanvasContextMenu } from "./GraphCanvasContextMenu";
import { GraphCanvasDependencyTraceBar } from "./GraphCanvasDependencyTraceBar";
import {
  GraphCanvasEdgeDropHint,
  GraphCanvasEdgeDropPreview,
  GraphCanvasEdgeDropStatus,
} from "./GraphCanvasEdgeDrop";
import { GraphCanvasEdgeLayer } from "./GraphCanvasEdgeLayer";
import { GraphCanvasGroupFrame } from "./GraphCanvasGroupFrame";
import {
  GraphCanvasConnectionPreview,
  GraphCanvasConnectionRejectionHint,
  graphCanvasGridClassName,
  GraphCanvasGridSync,
  GraphCanvasMarqueeOverlay,
  GraphCanvasViewportLayer,
} from "./GraphCanvasInteractionLayers";
import { GraphCanvasMiniMap } from "./GraphCanvasMiniMap";
import { GraphCanvasNode } from "./GraphCanvasNode";
import { GraphCanvasNodeFinder } from "./GraphCanvasNodeFinder";
import { GraphCanvasAnnouncementStatus, GraphCanvasConnectionStatus } from "./GraphCanvasStatus";
import { GraphCanvasToolbar } from "./GraphCanvasToolbar";
import {
  GraphCanvasWireTieHandle,
  GraphCanvasWireTieReveal,
  GraphCanvasWireTieStrokePreview,
} from "./GraphCanvasWireTies";

const noWireTies: GraphEditorWireTie[] = [];
const noAnnotations: GraphEditorAnnotation[] = [];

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
}: GraphCanvasProps & GraphCanvasKeyboardProps) {
  // Fast interaction state (viewport, selection, drags, connections, surface gestures, pins) lives
  // in one headless controller. This component subscribes only to the domains it renders; the
  // viewport transform, marquee, and connection preview subscribe on their own.
  const runtime = useGraphCanvasRuntime({ defaultViewport, defaultZoom, workCounters });
  const { interaction, surfaceRef, viewportRef, workRef } = runtime;
  const selectionDocument = React.useMemo(() => ({ nodes, edges, groups }), [edges, groups, nodes]);
  const controlledSelection = useGraphCanvasControlledSelection({
    selectedNodeId,
    selectedEdgeId,
    selectedGroupId,
    selectedNodeIds,
    selectedEdgeIds,
    selectedGroupIds,
  });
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
      onSelectionChange?.(getGraphCanvasPrimarySelection(selection, nodeById, edges));
    },
    onNodesChange,
    onNodesChangeEnd,
  });
  const selection = useGraphCanvasSelection({
    interaction,
    selectionDocument,
    selectionMode,
    onNodePointerSelect,
  });
  const {
    commitSelectionState,
    currentSelectedEdgeId,
    currentSelectedGroupId,
    currentSelectedGroupIds,
    currentSelectedNodeId,
    currentSelectedNodeIds,
    getSelectionModeFromEvent,
    selectItem,
  } = selection;
  const currentZoom = useGraphCanvasInteractionSelector(
    interaction,
    "viewport",
    (current) => current.getViewport().zoom,
  );
  const { canvasDetailLevel, resolvedSemanticZoom } = useGraphCanvasDetailLevel(
    interaction,
    semanticZoom,
    onDetailLevelChange,
  );
  const pins = useGraphCanvasInteractionSelector(
    interaction,
    "pins",
    (current) => current.getState().pins,
  );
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

  const committedWireTies = wireTies ?? noWireTies;
  // Canvas notes (#218); `enableAnnotations={false}` draws, finds and edits none.
  const committedAnnotations = enableAnnotations ? (annotations ?? noAnnotations) : noAnnotations;
  const canEditAnnotations = enableAnnotations && !readOnly && Boolean(onAnnotationsChange);
  const nodeScene = useGraphCanvasNodeScene({
    runtime,
    currentZoom,
    nodes,
    edges,
    groups,
    hiddenNodeIds,
    hiddenEdgeIds,
    virtualization,
    showPortColumnHeaders,
    getNodeWidth,
    renderNodeBody,
    getNodeBodyHeight,
    pins,
    pendingConnection,
    connectionDrag,
  });
  const {
    collapseMembership,
    collapseProjection,
    hiddenNodeIdSet,
    layoutOptions,
    miniMapNodes,
    nodeById,
    nodeLayerIndex,
    renderPlan,
    renderedGroupBounds,
    renderedNodes,
  } = nodeScene;
  const edgeScene = useGraphCanvasEdgeScene({
    runtime,
    currentZoom,
    nodes,
    edges,
    committedWireTies,
    measurePorts,
    nodeScene,
    selection,
    pins,
    pendingConnection,
    connectionDrag,
  });
  const {
    draggedTieId,
    draggedTiePosition,
    edgePortPoints,
    edgeRenderPlan,
    getEdgeGeometry,
    renderedWireTies,
    revealedEdge,
    tiedEdgeById,
    visibleEdges,
  } = edgeScene;
  const selectedNode = currentSelectedNodeId ? nodeById.get(currentSelectedNodeId) : undefined;
  const selectedEdge = React.useMemo(
    () => edges.find((edge) => edge.id === currentSelectedEdgeId),
    [currentSelectedEdgeId, edges],
  );
  const dependencyTraceModel = useGraphCanvasDependencyTrace({
    dependencyTrace,
    defaultDependencyTrace,
    onDependencyTraceChange,
    nodes,
    edges,
    nodeById,
    workRef,
  });
  const { changeDependencyTrace, traceActive, traceDescription, traceDirection, traceResult } =
    dependencyTraceModel;
  /** The toolbar's trace buttons (#161): trace the selected nodes, or clear with `null`. */
  const traceSelectedNodes = (direction: GraphEditorDependencyDirection | null) => {
    changeDependencyTrace(
      direction && currentSelectedNodeIds.length > 0
        ? { nodeIds: [...currentSelectedNodeIds], direction }
        : null,
    );
  };

  const viewportCommands = useGraphCanvasViewportCommands({
    runtime,
    viewportControlRef,
    canvasSize,
    minZoom,
    maxZoom,
    enablePan,
    enableWheelZoom,
    surfaceGestures,
    nodes,
    committedWireTies,
    committedAnnotations,
    nodeScene,
    tieRoutes: edgeScene.tieRoutes,
  });
  const ties = useGraphCanvasWireTies({
    runtime,
    edges,
    committedWireTies,
    readOnly,
    wireTieMode,
    onWireTiesChange,
    onWireTieModeChange,
    edgeScene,
  });
  const { canEditWireTies } = ties;
  const wireTieToolActive = canEditWireTies && wireTieMode;
  /** Whether a one-finger drag on the empty canvas starts a canvas gesture (#179). */
  const surfaceOwnsTouch = !readOnly && (enablePan || enableMarqueeSelection || wireTieToolActive);
  const notes = useGraphCanvasAnnotations({
    runtime,
    nodes,
    groups,
    committedAnnotations,
    canEditAnnotations,
    onAnnotationsChange,
    editingAnnotationId,
    onEditingAnnotationIdChange,
    currentSelection: selection.currentSelection,
    canvasDetailLevel,
    nodeScene,
    getVisibleGraphBounds: viewportCommands.getVisibleGraphBounds,
  });

  const connections = useGraphCanvasConnections({
    nodes,
    edges,
    readOnly,
    isConnectionValid,
    getConnectionRejectionMessage,
    onConnectionCreate,
    onConnectionComplete,
    onConnectionRewire,
    onConnectionDelete,
    onConnectionDisconnect,
    onConnectionReject,
    onEdgesChange,
    nodeScene,
    selection,
    pendingConnection,
    connectionDrag,
  });
  const connectionGesture = useGraphCanvasConnectionGesture({
    runtime,
    readOnly,
    onConnectionStart,
    onConnectionCancel,
    onConnectionDrop,
    pendingConnection,
    connectionDrag,
    canvasDetailLevel,
    currentZoom,
    selectEdge: selection.selectEdge,
    connections,
  });
  const nodeDetailLevels = useGraphCanvasNodeDetailLevels({
    canvasDetailLevel,
    getNodeDetailLevel,
    renderedNodes,
    focusedNodeId: pins.focusedNodeId,
    pendingConnection,
    connectionDrag,
    connectionHoverNodeId: connectionGesture.connectionHoverNodeId,
    workRef,
  });
  const edgeDrop = useGraphCanvasEdgeDrop({
    runtime,
    nodes,
    readOnly,
    getNodeDropOnEdge,
    onNodeDropOnEdge,
    edgeScene,
  });
  const { edgeDropEnabled } = edgeDrop;
  const gestures = useGraphCanvasGestures({
    runtime,
    nodes,
    groups,
    readOnly,
    enablePan,
    enableMarqueeSelection,
    surfaceGestures,
    getNodeDragGroupIds,
    selectionDocument,
    selection,
    selectionMode,
    nodeScene,
    edgeScene,
    edgeDrop,
    connectionGesture,
    wireTieToolActive,
    canEditWireTies,
    finishWireTieDrag: ties.finishWireTieDrag,
    finishWireTieStroke: ties.finishWireTieStroke,
    finishAnnotationDrag: notes.finishAnnotationDrag,
  });
  const menus = useGraphCanvasContextMenus({
    runtime,
    getEdgeMenuItems,
    getGroupMenuItems,
    selection,
    nodeScene,
    edgeScene,
    abortGestures: gestures.abortGestures,
  });
  const { contextMenu } = menus;

  const { focusedNodeId } = pins;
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

  const finder = useGraphCanvasNodeFinder({
    runtime,
    nodes,
    groups,
    readOnly,
    nodeFinder,
    nodeFinderOpen,
    onNodeFinderOpenChange,
    onGroupCollapsedChange,
    committedAnnotations,
    nodeScene,
    commitSelectionState,
    bringBoundsIntoView: viewportCommands.bringBoundsIntoView,
    setFocusedAnnotationId: notes.setFocusedAnnotationId,
  });
  const deleteSelection = useGraphCanvasDeleteSelection({
    nodes,
    edges,
    readOnly,
    onNodesChange,
    onEdgesChange,
    onConnectionDisconnect,
    collapseMembership,
    selection,
    selectedNode,
    selectedEdge,
    removeEdge: connections.removeEdge,
  });
  const handleKeyDown = useGraphCanvasKeyboard({
    runtime,
    nodes,
    groups,
    hiddenNodeIds,
    readOnly,
    wireTieMode,
    onWireTieModeChange,
    onNodesChange,
    onNodesChangeEnd,
    onConnectionCancel,
    isCancelKeyboardEvent,
    getKeyboardNavigationDirection,
    nodeScene,
    selection,
    dependencyTrace: dependencyTraceModel,
    clearConnectionRejection: connections.clearConnectionRejection,
    finderEnabled: finder.finderEnabled,
    openFinder: finder.openFinder,
    deleteSelection,
  });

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
          onClose={menus.closeContextMenu}
          restoreFocus={menus.restoreContextMenuFocus}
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
          onZoomChange={viewportCommands.commitZoom}
          onFitView={viewportCommands.fitView}
          onDeleteSelection={deleteSelection}
          onFindNode={finder.finderEnabled ? finder.openFinder : undefined}
          dependencyTraceDirection={traceActive ? traceDirection : null}
          onTraceDependencies={traceSelectedNodes}
          canTraceDependencies={currentSelectedNodeIds.length > 0}
          onAddAnnotation={canEditAnnotations ? notes.addAnnotation : undefined}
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
        data-wire-tie-mode={wireTieToolActive ? "true" : undefined}
        className={cn(
          "relative overflow-auto rounded-md border bg-editor-canvas",
          showGrid && graphCanvasGridClassName,
          // Touch action (#179): where a one-finger drag on the empty canvas is a canvas gesture
          // (pan, marquee or tie stroke), the browser must not take it for native scrolling. A
          // read-only canvas, or one with neither pan nor marquee, leaves touch to the browser,
          // like the node drag surfaces do (#171).
          surfaceOwnsTouch && "touch-none",
          wireTieToolActive && "cursor-crosshair select-none",
        )}
        style={{ height: typeof surfaceHeight === "number" ? `${surfaceHeight}px` : surfaceHeight }}
        onPointerDown={gestures.handleSurfacePointerDown}
        onPointerMove={gestures.handlePointerMove}
        onPointerUp={gestures.handleSurfaceRelease}
        // Gestures capture their pointer, so leaving the surface never ends one (#178). A pointer
        // the browser takes over, or a lost capture, ends it without a release.
        onPointerCancel={gestures.handleSurfaceGestureAbort}
        onLostPointerCapture={gestures.handleLostPointerCapture}
        onScroll={nodeScene.onSurfaceScroll}
        // Mouse events drive the canvas only where pointer events never arrive; `acceptsInput`
        // refuses the compatibility mouse events that follow a pointer press.
        onMouseDown={gestures.handleSurfacePointerDown}
        onMouseMove={gestures.handlePointerMove}
        onMouseUp={gestures.handleSurfaceRelease}
        onMouseLeave={gestures.handleSurfaceGestureAbort}
        onDragOver={edgeDropEnabled ? edgeDrop.handleSurfaceDragOver : undefined}
        onDragLeave={edgeDropEnabled ? edgeDrop.handleSurfaceDragLeave : undefined}
        onDrop={edgeDropEnabled ? edgeDrop.handleSurfaceDrop : undefined}
      >
        {/* Mounted up front, so assistive technology announces each rejection as it is inserted.
            It sticks to the visible top-left corner and takes no layout space. */}
        {showConnectionRejectionStatus ? (
          <GraphCanvasConnectionStatus connectionRejection={connections.connectionRejection} />
        ) : null}
        {onWireTiesChange ? (
          <GraphCanvasAnnouncementStatus
            data-slot="workflow-builder-wire-tie-status"
            announcement={ties.wireTieStatus}
          />
        ) : null}
        {canEditAnnotations ? (
          <GraphCanvasAnnouncementStatus
            data-slot="workflow-builder-annotation-status"
            announcement={notes.annotationStatus}
          />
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
        {finder.finderOpen ? (
          <GraphCanvasNodeFinder
            className="absolute top-3 right-3 z-30"
            search={finder.searchNodes}
            onChoose={finder.chooseFoundNode}
            onClose={finder.closeFinder}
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
                          menus.openGroupMenu(
                            sourceGroup,
                            menus.getGroupMenuAnchor(group.groupId, input),
                            "trigger",
                          ),
                      }
                    : null
                }
                frameMenuHandlers={hasMenu ? menus.getGroupFrameMenuHandlers(sourceGroup) : null}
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
                  if (!gestures.acceptsPress(event)) {
                    return;
                  }
                  selectItem(
                    { type: "group", id: group.groupId },
                    getSelectionModeFromEvent(event),
                  );
                  if (hasMenu) {
                    // A touch held still opens the group menu (#221); moving first drags.
                    menus.startMenuLongPress(event, (context) =>
                      menus.openGroupMenu(sourceGroup, context, "frame"),
                    );
                  }
                  gestures.beginGroupDrag(event, group.nodeIds);
                }}
                onFrameKeyDown={(event) => {
                  if (hasMenu && menus.handleGroupMenuKey(event, sourceGroup)) {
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
            <GraphCanvasEdgeLayer
              runtime={runtime}
              readOnly={readOnly}
              canvasDetailLevel={canvasDetailLevel}
              nodeScene={nodeScene}
              edgeScene={edgeScene}
              selection={selection}
              hoveredEdgeId={pins.hoveredEdgeId}
              traceResult={traceResult}
              contextMenus={menus}
              removeEdge={connections.removeEdge}
              beginRewire={connectionGesture.beginRewire}
            />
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
                  planGraphCanvasWireTieFromStroke(stroke, ties.getWireTieStrokeCandidates())
                    ?.edgeIds.length ?? 0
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
              // Document order, with the primary selected node raised above every other node.
              layer={
                node.id === currentSelectedNodeId
                  ? nodeLayerIndex.size + 1
                  : (nodeLayerIndex.get(node.id) ?? 0)
              }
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
              connectionTargets={connections.connectionTargets.get(node.id)}
              detailLevel={nodeDetailLevels.get(node.id) ?? canvasDetailLevel}
              dependencyTrace={
                traceResult ? (traceResult.nodes.get(node.id) ?? "dimmed") : undefined
              }
              onNodeSelect={selection.selectNodeFromKeyboard}
              onNodeMinimizedChange={onNodesChange ? changeNodeMinimized : undefined}
              onStartConnection={connectionGesture.handleStartConnection}
              onCompleteConnection={connectionGesture.completeConnection}
              onInputPointerUp={connectionGesture.handleInputPointerUp}
              onOutputPointerDown={connectionGesture.handleOutputPointerDown}
              onOutputPointerUp={connectionGesture.handleOutputPointerUp}
              onNodePointerDown={gestures.handleNodePointerDown}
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
                  ties.beginWireTieDrag(event, tie);
                }}
                onMove={(dx, dy) =>
                  ties.commitWireTieChange({
                    type: "move",
                    tieId: tie.id,
                    x: tie.x + dx,
                    y: tie.y + dy,
                  })
                }
                onRemove={() => ties.removeWireTie(tie.id)}
              />
            );
          })}
          {notes.renderedAnnotations.length > 0 ? (
            <GraphCanvasAnnotationLayer
              controller={interaction}
              annotations={notes.renderedAnnotations}
              editable={canEditAnnotations}
              iconOnly={notes.annotationsIconOnly}
              editingId={notes.currentEditingAnnotationId}
              zIndex={nodeLayerIndex.size + 1}
              isDimmed={
                traceResult
                  ? (annotation) =>
                      annotation.attachedTo?.type !== "node" ||
                      !traceResult.nodes.has(annotation.attachedTo.id)
                  : undefined
              }
              describeTarget={notes.describeAnnotationTarget}
              getAttachCandidates={notes.getAnnotationAttachCandidates}
              onEditingChange={notes.setEditingAnnotation}
              onFocusChange={notes.setFocusedAnnotationId}
              onPointerDown={notes.beginAnnotationDrag}
              onChange={notes.changeAnnotation}
              onRemove={notes.removeAnnotation}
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
            describe={connections.describeConnectionDragRejection}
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
