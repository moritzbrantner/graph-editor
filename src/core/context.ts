import type { EditorEntityId } from "@moenarch/editor-core/entities";

import { addGraphEditorEdge } from "./mutations";
import { wouldCreateGraphEditorCycle } from "./graph";
import type {
  GraphEditorConnectionInput,
  GraphEditorConnectionValidationOptions,
  GraphEditorConnectionValidity,
  GraphEditorDocument,
  GraphEditorDocumentContext,
  GraphEditorEdge,
} from "./types";
import { createUniqueId } from "./utils";

export function createGraphEditorDocumentContext<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
): GraphEditorDocumentContext<TNodeData, TEdgeData, TPortType> {
  const nodeById = new Map<string, (typeof document.nodes)[number]>();
  const edgeById = new Map<EditorEntityId, GraphEditorEdge<TEdgeData>>();
  const adjacencyByNodeId = new Map<EditorEntityId, EditorEntityId[]>();
  const incomingEdgesByNodeId = new Map<EditorEntityId, GraphEditorEdge<TEdgeData>[]>();
  const outgoingEdgesByNodeId = new Map<EditorEntityId, GraphEditorEdge<TEdgeData>[]>();

  for (const node of document.nodes) {
    nodeById.set(node.id, node);
    adjacencyByNodeId.set(node.id, []);
    incomingEdgesByNodeId.set(node.id, []);
    outgoingEdgesByNodeId.set(node.id, []);
  }

  for (const edge of document.edges) {
    edgeById.set(edge.id, edge);
    const outgoing = outgoingEdgesByNodeId.get(edge.sourceNodeId);
    const incoming = incomingEdgesByNodeId.get(edge.targetNodeId);
    const adjacent = adjacencyByNodeId.get(edge.sourceNodeId);
    if (outgoing) {
      outgoing.push(edge);
    }
    if (incoming) {
      incoming.push(edge);
    }
    if (adjacent) {
      adjacent.push(edge.targetNodeId);
    }
  }

  const context: GraphEditorDocumentContext<TNodeData, TEdgeData, TPortType> = {
    nodeById,
    edgeById,
    adjacencyByNodeId,
    incomingEdgesByNodeId,
    outgoingEdgesByNodeId,
    getInputPort(nodeId, portId) {
      return nodeById.get(nodeId)?.inputs?.find((port) => port.id === portId) ?? null;
    },
    getOutputPort(nodeId, portId) {
      return nodeById.get(nodeId)?.outputs?.find((port) => port.id === portId) ?? null;
    },
    getIncomingEdgeToPort(nodeId, portId) {
      return (
        incomingEdgesByNodeId
          .get(nodeId)
          ?.find((edge) => edge.targetNodeId === nodeId && edge.targetPortId === portId) ?? null
      );
    },
    canReach(sourceNodeId, targetNodeId) {
      const visited = new Set([sourceNodeId]);
      const stack = [sourceNodeId];
      while (stack.length > 0) {
        const nodeId = stack.pop()!;
        if (nodeId === targetNodeId) {
          return true;
        }
        // Mark on discovery so parallel edges cannot inflate the pending stack.
        for (const next of adjacencyByNodeId.get(nodeId) ?? []) {
          if (!visited.has(next)) {
            visited.add(next);
            stack.push(next);
          }
        }
      }
      return false;
    },
  };
  return context;
}

export function validateGraphEditorConnection<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  connection: GraphEditorConnectionInput,
  options: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType> = {},
): GraphEditorConnectionValidity {
  // A rewire replaces the ignored edge, so evaluate the graph without it (including cycle reachability).
  const effectiveDocument =
    options.ignoreEdgeId === undefined
      ? document
      : { ...document, edges: document.edges.filter((edge) => edge.id !== options.ignoreEdgeId) };
  const context = createGraphEditorDocumentContext(effectiveDocument);
  const sourceNode = context.nodeById.get(connection.sourceNodeId);
  const targetNode = context.nodeById.get(connection.targetNodeId);
  if (!sourceNode || !targetNode) {
    return { valid: false, reason: "missing-node" };
  }
  if (!options.allowSelfConnections && connection.sourceNodeId === connection.targetNodeId) {
    return { valid: false, reason: "self-connection" };
  }
  const sourcePort = context.getOutputPort(connection.sourceNodeId, connection.sourcePortId);
  const targetPort = context.getInputPort(connection.targetNodeId, connection.targetPortId);
  if (!sourcePort || !targetPort) {
    return { valid: false, reason: "missing-port" };
  }
  if (
    !options.allowDuplicateEdges &&
    (context.outgoingEdgesByNodeId.get(connection.sourceNodeId) ?? []).some(
      (edge) =>
        edge.id !== options.ignoreEdgeId &&
        edge.sourcePortId === connection.sourcePortId &&
        edge.targetNodeId === connection.targetNodeId &&
        edge.targetPortId === connection.targetPortId,
    )
  ) {
    return { valid: false, reason: "duplicate" };
  }
  if (
    !options.allowOccupiedInputs &&
    (context.incomingEdgesByNodeId.get(connection.targetNodeId) ?? []).some(
      (edge) => edge.id !== options.ignoreEdgeId && edge.targetPortId === connection.targetPortId,
    )
  ) {
    return { valid: false, reason: "input-occupied" };
  }
  if (sourcePort.kind && targetPort.kind && sourcePort.kind !== targetPort.kind) {
    return { valid: false, reason: "kind-mismatch" };
  }
  if (options.arePortsCompatible) {
    const compatible = options.arePortsCompatible(sourcePort, targetPort, context);
    if (typeof compatible === "object") {
      return compatible;
    }
    if (!compatible) {
      return { valid: false, reason: "type-mismatch" };
    }
  }
  if (!options.allowCycles && wouldCreateGraphEditorCycle(effectiveDocument, connection, context)) {
    return { valid: false, reason: "cycle" };
  }
  return { valid: true };
}

export function connectGraphEditorNodes<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  connection: GraphEditorConnectionInput,
  options: GraphEditorConnectionValidationOptions<TNodeData, TEdgeData, TPortType> = {},
): GraphEditorDocument<TNodeData, TEdgeData, TPortType> {
  // Appending keeps every existing edge, so ignoreEdgeId (replacement semantics) must not apply.
  const { ignoreEdgeId: _ignoreEdgeId, ...appendOptions } = options;
  const validity = validateGraphEditorConnection(document, connection, appendOptions);
  if (!validity.valid) {
    return document;
  }
  return addGraphEditorEdge(document, {
    id: createGraphEditorEdgeId(document, connection),
    ...connection,
  } as GraphEditorEdge<TEdgeData>);
}

function createGraphEditorEdgeId<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  connection: GraphEditorConnectionInput,
) {
  const existingIds = new Set<string>();
  for (const edge of document.edges) {
    existingIds.add(edge.id);
  }
  return createUniqueId(
    `${connection.sourceNodeId}:${connection.sourcePortId}->${connection.targetNodeId}:${connection.targetPortId}`,
    existingIds,
  );
}
