import {
  describeGraphEditorConnectionRejection,
  graphEditorConnectionRejectionFallbackText,
  type GraphEditorDocument,
  validateGraphEditorConnection,
} from "../../core";
import type { GraphNodeConnectionTargets, GraphNodePortConnectionTarget } from "../nodes";
import type {
  GraphCanvasConnection,
  GraphCanvasConnectionDrag,
  GraphCanvasConnectionDrop,
  GraphCanvasConnectionValidity,
  GraphCanvasConnectionValidityInput,
  GraphCanvasEdge,
  GraphCanvasNodeData,
  GraphCanvasPortDirection,
} from "./types";

/** Connection rules on the canvas: the default checker, its wording, and what a gesture may hit. */

export function getGraphCanvasConnectionValidity({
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
      arePortsCompatible: haveCompatibleGraphCanvasPortTypes,
    },
  );
}

/**
 * The default rejection sentence: "Cannot connect <source node> <output> to <target node> <input>:
 * <reason>." The reason comes from `describeGraphEditorConnectionRejection`, so a host `message`
 * on the validity is shown verbatim. Labels fall back to ids when an endpoint no longer exists.
 */
export function describeGraphCanvasConnectionRejection({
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
export type GraphCanvasConnectionGesture =
  | { type: "new"; sourceNodeId: string; sourcePortId: string }
  | { type: "rewire-source" | "rewire-target"; edge: GraphCanvasEdge };

/**
 * The end of a connection gesture that stays attached: a new connection's source output, or the
 * end of a rewired Edge that is not being dragged (its source for a dragged target, its target
 * for a dragged source).
 */
function getGraphCanvasConnectionOrigin(
  gesture: GraphCanvasConnectionGesture,
): GraphCanvasConnectionDrop["endpoint"] {
  if (gesture.type === "new") {
    return { nodeId: gesture.sourceNodeId, portId: gesture.sourcePortId, direction: "output" };
  }
  const { edge } = gesture;
  return gesture.type === "rewire-target"
    ? { nodeId: edge.sourceNodeId, portId: edge.sourcePortId, direction: "output" }
    : { nodeId: edge.targetNodeId, portId: edge.targetPortId, direction: "input" };
}

/** The side a gesture's other end attaches to: outputs for a source rewire, else inputs. */
export function getGraphCanvasCandidateDirection(
  gesture: Pick<GraphCanvasConnectionGesture, "type">,
): GraphCanvasPortDirection {
  return gesture.type === "rewire-source" ? "output" : "input";
}

/** The connection a gesture would make if dropped on `nodeId`/`portId`. */
export function getGraphCanvasGestureConnection(
  gesture: GraphCanvasConnectionGesture,
  nodeId: string,
  portId: string,
): GraphCanvasConnection {
  const origin = getGraphCanvasConnectionOrigin(gesture);
  return origin.direction === "output"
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
}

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
export function getGraphCanvasConnectionTargets({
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
  const candidateDirection = getGraphCanvasCandidateDirection(gesture);
  const ignoreEdgeId = gesture.type === "new" ? undefined : gesture.edge.id;
  const origin = getGraphCanvasConnectionOrigin(gesture);
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const describe =
    describeRejection ??
    ((connection: GraphCanvasConnection, validity: GraphCanvasConnectionValidity) =>
      describeGraphCanvasConnectionRejection({ nodes: nodeById, connection, validity }));

  for (const node of candidateNodes) {
    const ports = (candidateDirection === "input" ? node.inputs : node.outputs) ?? [];
    const portTargets: Record<string, GraphNodePortConnectionTarget> = {};
    for (const port of ports) {
      const connection = getGraphCanvasGestureConnection(gesture, node.id, port.id);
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

/** The default compatibility rule: ports connect unless both name a type and the types differ. */
export function haveCompatibleGraphCanvasPortTypes(
  sourcePort: { type?: unknown },
  targetPort: { type?: unknown },
) {
  const sourceType = getGraphCanvasPortTypeSource(sourcePort);
  const targetType = getGraphCanvasPortTypeSource(targetPort);
  return !sourceType || !targetType || sourceType === targetType;
}

export function getGraphCanvasPortTypeSource(port: { type?: unknown }) {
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

/** What a dropped drag reports about itself: its operation and the end that stays attached. */
export function getGraphCanvasConnectionDropOrigin(
  drag: GraphCanvasConnectionDrag,
): Pick<GraphCanvasConnectionDrop, "operation" | "endpoint" | "edge"> {
  const endpoint = getGraphCanvasConnectionOrigin(drag);
  return drag.type === "new"
    ? { operation: "create", endpoint }
    : { operation: "rewire", endpoint, edge: drag.edge };
}
