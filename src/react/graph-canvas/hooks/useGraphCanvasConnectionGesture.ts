"use client";

import * as React from "react";

import {
  getGraphConnectionDragHoverTarget,
  moveGraphConnectionDragHover,
} from "../../connection-drag-hover";
import { getGraphCanvasConnectionDropOrigin, getGraphCanvasDragConnection } from "../connections";
import { captureGraphCanvasGesturePointer } from "../gesture-capture";
import {
  getGraphCanvasConnectionDropTarget,
  getGraphCanvasPointerPoint,
  getGraphCanvasPortElementFromPoint,
  getWorkflowPointer,
  isGraphCanvasPointerEvent,
} from "../input-targets";
import {
  type GraphCanvasConnectionDragStructure,
  isBeyondClickTolerance,
} from "../interaction-controller";
import type { GraphCanvasDetailLevel } from "../semantic-zoom";
import type {
  GraphCanvasConnectionDrag,
  GraphCanvasConnectionDrop,
  GraphCanvasEdge,
  GraphCanvasPortDirection,
  GraphCanvasProps,
  PendingConnection,
} from "../types";
import type { GraphCanvasConnections } from "./useGraphCanvasConnections";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

export type GraphCanvasConnectionGestureHandlers = ReturnType<
  typeof useGraphCanvasConnectionGesture
>;

/** Connecting and rewiring by port drag, or by activating an output and then an input. */
export function useGraphCanvasConnectionGesture({
  runtime: { interaction, viewportRef, surfaceRef, gestureCaptureRef },
  readOnly,
  onConnectionStart,
  onConnectionCancel,
  onConnectionDrop,
  pendingConnection,
  connectionDrag,
  canvasDetailLevel,
  currentZoom,
  selectEdge,
  connections: {
    addConnection,
    clearConnectionRejection,
    getConnectionValidity,
    removeEdge,
    rewireConnection,
  },
}: Pick<
  GraphCanvasProps,
  "readOnly" | "onConnectionStart" | "onConnectionCancel" | "onConnectionDrop"
> & {
  runtime: GraphCanvasRuntime;
  pendingConnection: PendingConnection | null;
  connectionDrag: GraphCanvasConnectionDragStructure | null;
  canvasDetailLevel: GraphCanvasDetailLevel;
  currentZoom: number;
  selectEdge: GraphCanvasSelectionModel["selectEdge"];
  connections: GraphCanvasConnections;
}) {
  const suppressNextPortClickRef = React.useRef(false);
  /** The element a connection drag hovers, by hit test (see `connection-drag-hover.ts`). */
  const connectionDragHoverRef = React.useRef<Element | null>(null);
  const canvasDetailLevelRef = React.useRef(canvasDetailLevel);
  canvasDetailLevelRef.current = canvasDetailLevel;
  // The node under a connection drag below full detail, drawn with its ports so it can be targeted.
  const [connectionHoverNodeId, setConnectionHoverNodeId] = React.useState<string | null>(null);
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

  /** Follows a connection drag: hover, the ports it reveals, its preview and candidate. */
  const moveConnectionDrag = (
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
    drag: GraphCanvasConnectionDrag,
    eventZoom: number,
  ) => {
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
      getConnectionDragCandidate(event, drag),
      onConnectionStart,
    );
  };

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

  /** Drops a connection or rewire drag without connecting or detaching anything (#178). */
  const cancelConnectionDrag = () => {
    const connectionDrag = interaction.cancelConnectionDrag();
    if (connectionDrag?.type === "new" && connectionDrag.started) {
      onConnectionCancel?.();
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

  /** Starts dragging one end of an Edge to another port. */
  const beginRewire = (
    event: React.PointerEvent<Element>,
    edge: GraphCanvasEdge,
    type: "rewire-source" | "rewire-target",
  ) => {
    event.stopPropagation();
    selectEdge(edge);
    const pointerPoint = getGraphCanvasPointerPoint(event, viewportRef.current, currentZoom);
    clearConnectionRejection();
    interaction.beginConnectionDrag({ type, edge, startPoint: pointerPoint, pointerPoint });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
  };

  return {
    beginRewire,
    cancelConnectionDrag,
    completeConnection,
    completeConnectionDragFromPointer,
    connectionHoverNodeId,
    handleInputPointerUp,
    handleOutputPointerDown,
    handleOutputPointerUp,
    handleStartConnection,
    moveConnectionDrag,
  };
}
