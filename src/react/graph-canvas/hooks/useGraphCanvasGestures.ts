"use client";

import * as React from "react";

import {
  clearGraphEditorSelection,
  getGraphEditorSelectionFromSpatialIndex,
  graphEditorAnnotationMinSize,
  normalizeGraphEditorBounds,
  queryGraphEditorNodesNearBounds,
  replaceGraphEditorSelection,
  updateGraphEditorSelection,
} from "../../../core";
import { isGraphNodeDragTarget } from "../../nodes";
import { graphCanvasAnnotationDragThreshold } from "../annotations";
import {
  captureGraphCanvasGesturePointer,
  handOffGraphCanvasGestureCapture,
  releaseGraphCanvasGestureCapture,
} from "../gesture-capture";
import {
  getGraphCanvasPointerPoint,
  getGraphCanvasPointerType,
  getWorkflowPointer,
  type GraphCanvasInputEvent,
  isGraphCanvasInteractiveTarget,
  isGraphCanvasOverlayTarget,
  isGraphCanvasPointerEvent,
  isGraphCanvasSurfaceChromePress,
} from "../input-targets";
import {
  getGraphCanvasSelectionDragNodeIds,
  getGraphCanvasSnappedNodePosition,
  getGraphCanvasSnapQueryBounds,
  graphCanvasSnapDistance,
  orderedGraphCanvasNodeIds,
} from "../node-drag";
import { getWorkflowEdgeEndpointPoint } from "../port-geometry";
import {
  countGraphCanvasSelectionItems,
  getGraphCanvasMarqueeEdgeAndGroupItems,
  type GraphCanvasSelectionDocument,
  isGraphCanvasSelectionItemSelected,
} from "../selection";
import {
  getGraphCanvasModifierState,
  graphCanvasDefaultSurfaceGestures,
  resolveGraphCanvasSurfaceDragAction,
} from "../surface-gestures";
import type {
  GraphCanvasGroup,
  GraphCanvasNodeData,
  GraphCanvasPoint,
  GraphCanvasProps,
  MarqueeState,
} from "../types";
import { graphCanvasWireTieDragThreshold } from "../wire-ties";
import type { GraphCanvasConnectionGestureHandlers } from "./useGraphCanvasConnectionGesture";
import type { GraphCanvasEdgeDropTracking } from "./useGraphCanvasEdgeDrop";
import type { GraphCanvasEdgeScene } from "./useGraphCanvasEdgeScene";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

/**
 * The canvas's pointer gestures: one press starts one of node drag, marquee, pan, tie stroke, or a
 * plain click, and this hook moves, releases and aborts whichever is active, including the
 * connection, tie and note drags other hooks begin.
 */
export function useGraphCanvasGestures({
  runtime: { interaction, viewportRef, surfaceRef, gestureCaptureRef, workRef },
  nodes,
  groups,
  readOnly,
  enablePan,
  enableMarqueeSelection,
  surfaceGestures,
  getNodeDragGroupIds,
  selectionDocument,
  selection: { commitSelectionState, getNodePointerSelectionItem, getSelectionModeFromEvent },
  selectionMode,
  nodeScene: {
    collapseMembership,
    groupBounds,
    hiddenNodeIdSet,
    layoutOptions,
    nodeById,
    nodeIndex,
  },
  edgeScene: { edgeGeometry, edgePortPoints, tieRoutes, visibleEdges },
  edgeDrop: {
    completeNodeEdgeDrop,
    edgeDropEnabled,
    forgetEdgeDropVerdict,
    updateEdgeDropCandidate,
  },
  connectionGesture: {
    cancelConnectionDrag,
    completeConnectionDragFromPointer,
    moveConnectionDrag,
  },
  wireTieToolActive,
  canEditWireTies,
  finishWireTieDrag,
  finishWireTieStroke,
  finishAnnotationDrag,
}: Pick<
  GraphCanvasProps,
  "nodes" | "readOnly" | "surfaceGestures" | "getNodeDragGroupIds" | "selectionMode"
> &
  Required<Pick<GraphCanvasProps, "enablePan" | "enableMarqueeSelection">> & {
    runtime: GraphCanvasRuntime;
    groups: GraphCanvasGroup[];
    selectionDocument: GraphCanvasSelectionDocument;
    selection: GraphCanvasSelectionModel;
    nodeScene: GraphCanvasNodeScene;
    edgeScene: GraphCanvasEdgeScene;
    edgeDrop: GraphCanvasEdgeDropTracking;
    connectionGesture: GraphCanvasConnectionGestureHandlers;
    /** The tie tool is armed, so every press on the surface draws a tie stroke. */
    wireTieToolActive: boolean;
    canEditWireTies: boolean;
    finishWireTieDrag: () => void;
    finishWireTieStroke: (commit: boolean) => void;
    finishAnnotationDrag: () => void;
  }) {
  /**
   * Ends a node drag; only a `released` pointer can turn a drag that never moved into a click.
   * `report: false` skips `onNodesChangeEnd`, for a drop the host took (#200).
   */
  const finishNodeDrag = (released = false, report = true) => {
    forgetEdgeDropVerdict();
    interaction.endNodeDrag(nodes, released, report);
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
      moveConnectionDrag(event, connection.drag, eventZoom);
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
        originalX: node.x,
        originalY: node.y,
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

  /** Starts dragging a group's members from its frame or card, whatever else is selected. */
  const beginGroupDrag = (
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
    nodeIds: readonly string[],
  ) => {
    if (readOnly || (event.button !== 0 && event.button !== undefined)) {
      return;
    }
    const firstNode = nodeIds.flatMap((nodeId) => {
      const node = nodeById.get(nodeId);
      return node ? [node] : [];
    })[0];
    if (!firstNode) {
      return;
    }
    const pointer = getWorkflowPointer(event);
    const originalPositions = Object.fromEntries(
      nodeIds.flatMap((nodeId) => {
        const dragNode = nodeById.get(nodeId);
        return dragNode ? [[nodeId, { x: dragNode.x, y: dragNode.y }]] : [];
      }),
    ) as Record<string, GraphCanvasPoint>;
    interaction.beginNodeDrag({
      nodeId: firstNode.id,
      nodeIds: orderedGraphCanvasNodeIds(nodes, nodeIds),
      startX: pointer.x,
      startY: pointer.y,
      originalX: firstNode.x,
      originalY: firstNode.y,
      originalPositions,
    });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, event.currentTarget, true);
  };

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
    if (wireTieToolActive || dragAction === "wire-tie") {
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
    cancelConnectionDrag();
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

  return {
    abortGestures,
    acceptsPress,
    beginGroupDrag,
    handleLostPointerCapture,
    handleNodePointerDown,
    handlePointerMove,
    handleSurfaceGestureAbort,
    handleSurfacePointerDown,
    handleSurfaceRelease,
  };
}
