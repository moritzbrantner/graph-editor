import { createGraphEditorDocumentContext } from "./context";
import type {
  GraphEditorConnectionInput,
  GraphEditorDocument,
  GraphEditorEdge,
  GraphEditorNode,
} from "./types";

export type GraphEditorIndexedNode<TData = Record<string, unknown>, TPortType = unknown> = {
  id: string;
  index: number;
  label: string;
  properties: GraphEditorNode<TData, TPortType>;
};

export type GraphEditorIndexedEdge<TData = Record<string, unknown>> = {
  directed: true;
  id: string;
  index: number;
  source: string;
  target: string;
  properties: GraphEditorEdge<TData>;
};

export type GraphEditorSubgraph<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = {
  nodes: Array<GraphEditorIndexedNode<TNodeData, TPortType>>;
  edges: Array<GraphEditorIndexedEdge<TEdgeData>>;
  summary: {
    edgeCount: number;
    offset: number;
    selectedNodeCount: number;
    totalCount: number;
  };
};

export type GraphEditorGraphIndex<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = {
  getEdgeById(edgeId: string): GraphEditorIndexedEdge<TEdgeData> | null;
  getNodeById(nodeId: string): GraphEditorIndexedNode<TNodeData, TPortType> | null;
  getSubgraph(query: {
    offset?: number;
    limit?: number;
  }): GraphEditorSubgraph<TNodeData, TEdgeData, TPortType>;
};

export function createGraphEditorGraphIndex<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) {
  const nodes: Array<GraphEditorIndexedNode<TNodeData, TPortType>> = [];
  const nodeLookup = new Map<string, GraphEditorIndexedNode<TNodeData, TPortType>>();

  for (let index = 0; index < document.nodes.length; index += 1) {
    const node = document.nodes[index]!;
    const indexedNode: GraphEditorIndexedNode<TNodeData, TPortType> = {
      id: node.id,
      index,
      label: node.label,
      properties: node,
    };
    nodes.push(indexedNode);
    nodeLookup.set(indexedNode.id, indexedNode);
  }

  const edges: Array<GraphEditorIndexedEdge<TEdgeData>> = [];
  const edgeLookup = new Map<string, GraphEditorIndexedEdge<TEdgeData>>();

  for (let index = 0; index < document.edges.length; index += 1) {
    const edge = document.edges[index]!;
    if (!nodeLookup.has(edge.sourceNodeId) || !nodeLookup.has(edge.targetNodeId)) {
      continue;
    }

    const indexedEdge: GraphEditorIndexedEdge<TEdgeData> = {
      directed: true,
      id: edge.id,
      index,
      source: edge.sourceNodeId,
      target: edge.targetNodeId,
      properties: edge,
    };
    edges.push(indexedEdge);
    edgeLookup.set(indexedEdge.id, indexedEdge);
  }

  return {
    getEdgeById(edgeId: string) {
      return edgeLookup.get(edgeId) ?? null;
    },
    getNodeById(nodeId: string) {
      return nodeLookup.get(nodeId) ?? null;
    },
    getSubgraph(query: { offset?: number; limit?: number }) {
      const offset = Math.max(0, Math.trunc(query.offset ?? 0));
      const limit = Math.max(0, Math.trunc(query.limit ?? nodes.length));
      const selectedNodes = nodes.slice(offset, offset + limit);
      const selectedNodeIds = new Set(selectedNodes.map((node) => node.id));
      const selectedEdges = edges.filter(
        (edge) => selectedNodeIds.has(edge.source) && selectedNodeIds.has(edge.target),
      );
      return {
        edges: selectedEdges,
        nodes: selectedNodes,
        summary: {
          edgeCount: selectedEdges.length,
          offset,
          selectedNodeCount: selectedNodes.length,
          totalCount: nodes.length,
        },
      };
    },
  } satisfies GraphEditorGraphIndex<TNodeData, TEdgeData, TPortType>;
}

// Follow outgoing edges for cycle paths, incoming edges for dependency-first order.
// Resuming a frame at its next edge preserves recursive DFS order on shared dependencies.
function walkGraph<TNodeData, TEdgeData, TPortType>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  operation:
    | { kind: "cycles"; paths: string[][] }
    | { kind: "acyclic" }
    | { kind: "order"; nodes: GraphEditorNode<TNodeData, TPortType>[] },
) {
  type Node = GraphEditorNode<TNodeData, TPortType>;
  const context = createGraphEditorDocumentContext(document);
  const reverse = operation.kind === "order";
  const adjacency = reverse ? context.incomingEdgesByNodeId : context.outgoingEdgesByNodeId;
  const stack: { node: Node; edges: readonly GraphEditorEdge<TEdgeData>[]; index: number }[] = [];
  // A nonnegative index identifies the active path suffix. Finished nodes stay marked.
  const positions = new Map<string, number>();
  function enter(node: Node) {
    positions.set(node.id, stack.length);
    stack.push({ node, edges: adjacency.get(node.id) ?? [], index: 0 });
  }

  for (const root of document.nodes) {
    if (positions.has(root.id)) continue;
    enter(root);
    while (stack.length > 0) {
      const frame = stack[stack.length - 1]!;
      if (frame.index === frame.edges.length) {
        stack.pop();
        positions.set(frame.node.id, -1);
        if (operation.kind === "order") operation.nodes.push(frame.node);
        continue;
      }
      const edge = frame.edges[frame.index++]!;
      const id = reverse ? edge.sourceNodeId : edge.targetNodeId;
      const start = positions.get(id);
      if (start === undefined) {
        const node = context.nodeById.get(id);
        if (node) enter(node);
      } else if (start >= 0) {
        if (operation.kind === "acyclic") return false;
        if (operation.kind === "cycles") {
          const cycle = stack.slice(start).map((step) => step.node.id);
          cycle.push(id);
          operation.paths.push(cycle);
        }
      }
    }
  }
  return true;
}

export function detectGraphEditorCycles<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) {
  const cycles: string[][] = [];
  walkGraph(document, { kind: "cycles", paths: cycles });
  return cycles;
}

export function wouldCreateGraphEditorCycle<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  connection: GraphEditorConnectionInput,
  context = createGraphEditorDocumentContext(document),
) {
  if (connection.sourceNodeId === connection.targetNodeId) {
    return true;
  }
  return context.canReach(connection.targetNodeId, connection.sourceNodeId);
}

export function isGraphEditorDirectedAcyclicGraph<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) {
  return walkGraph(document, { kind: "acyclic" });
}

export function topologicallySortGraphEditorNodes<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) {
  const sorted: Array<GraphEditorNode<TNodeData, TPortType>> = [];
  walkGraph(document, { kind: "order", nodes: sorted });
  return sorted;
}
