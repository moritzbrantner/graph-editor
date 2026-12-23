"use client";

import * as React from "react";

import { clearGraphEditorSelection } from "../../../core";
import type { GraphNodeConnectionTargets } from "../../nodes";
import {
  describeGraphCanvasConnectionRejection,
  getGraphCanvasConnectionTargets,
  getGraphCanvasGestureConnection,
  type GraphCanvasConnectionGesture,
} from "../connections";
import type { GraphCanvasConnectionDragStructure } from "../interaction-controller";
import type {
  GraphCanvasConnection,
  GraphCanvasConnectionAttemptInput,
  GraphCanvasConnectionDrag,
  GraphCanvasConnectionRejection,
  GraphCanvasDisconnectReason,
  GraphCanvasEdge,
  GraphCanvasProps,
  PendingConnection,
} from "../types";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

/** Shared empty connection-target map, so idle renders pass every node the same `undefined`. */
const graphCanvasNoConnectionTargets: ReadonlyMap<string, GraphNodeConnectionTargets> = new Map();

export type GraphCanvasConnections = ReturnType<typeof useGraphCanvasConnections>;

/**
 * Connection edits: every attempt, by pointer or keyboard, is checked, refused with its reason or
 * reported to the host here, and a gesture's candidate ports get the same verdicts.
 */
export function useGraphCanvasConnections({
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
  nodeScene: { nodeById, renderedNodes },
  selection: { commitSelectionState, currentSelectedEdgeId },
  pendingConnection,
  connectionDrag,
}: Pick<
  GraphCanvasProps,
  | "nodes"
  | "edges"
  | "getConnectionRejectionMessage"
  | "onConnectionCreate"
  | "onConnectionComplete"
  | "onConnectionRewire"
  | "onConnectionDelete"
  | "onConnectionDisconnect"
  | "onConnectionReject"
  | "onEdgesChange"
> &
  Required<Pick<GraphCanvasProps, "readOnly" | "isConnectionValid">> & {
    nodeScene: GraphCanvasNodeScene;
    selection: GraphCanvasSelectionModel;
    pendingConnection: PendingConnection | null;
    connectionDrag: GraphCanvasConnectionDragStructure | null;
  }) {
  // The last refused connection attempt, shown in the status region until the next attempt. The
  // id rekeys the message so a repeated identical rejection is announced again.
  const [connectionRejection, setConnectionRejection] = React.useState<{
    id: number;
    rejection: GraphCanvasConnectionRejection;
  } | null>(null);
  const connectionRejectionIdRef = React.useRef(0);
  const clearConnectionRejection = React.useCallback(() => setConnectionRejection(null), []);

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
        connection: getGraphCanvasGestureConnection(drag, drag.targetNodeId, drag.targetPortId),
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

  return {
    addConnection,
    clearConnectionRejection,
    connectionRejection,
    connectionTargets,
    describeConnectionDragRejection,
    getConnectionValidity,
    removeEdge,
    rewireConnection,
  };
}
