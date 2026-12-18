/**
 * Upstream and downstream dependency tracing (#161).
 *
 * A trace walks the directed connections of a graph from one or more root nodes and reports which
 * nodes and edges lie on their dependency paths. It reads the document context's incoming and
 * outgoing edge lists (`createGraphEditorDocumentContext`) instead of keeping an index of its own,
 * visits each reached node once (so cycles end) and keeps every traversed edge (so parallel
 * branches between the same nodes all stay on the path). Tracing never edits the document.
 */

/** Which way a trace follows connections: to the sources a node depends on, to its dependents, or both. */
export type GraphEditorDependencyDirection = "upstream" | "downstream" | "both";

/** How a node takes part in a trace. `both` marks a node reached in each direction (a cycle). */
export type GraphEditorDependencyTraceRole = "root" | "upstream" | "downstream" | "both";

/** How an edge takes part in a trace. */
export type GraphEditorDependencyEdgeRole = "upstream" | "downstream" | "both";

/** The connection shape a trace needs. Document edges and canvas edges both satisfy it. */
export type GraphEditorDependencyEdge = {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
};

/**
 * Incoming and outgoing edges per node. A `GraphEditorDocumentContext` satisfies it, so a trace
 * reuses the context a host already built.
 */
export type GraphEditorDependencyAdjacency = {
  incomingEdgesByNodeId: ReadonlyMap<string, readonly GraphEditorDependencyEdge[]>;
  outgoingEdgesByNodeId: ReadonlyMap<string, readonly GraphEditorDependencyEdge[]>;
};

export type GraphEditorDependencyTrace = {
  direction: GraphEditorDependencyDirection;
  /** The roots the trace started from, deduplicated, in the order given. */
  rootNodeIds: readonly string[];
  /** Every node on a dependency path, roots included, in the order the walk reached them. */
  nodes: ReadonlyMap<string, GraphEditorDependencyTraceRole>;
  /** Every edge on a dependency path, in the order the walk traversed them. */
  edges: ReadonlyMap<string, GraphEditorDependencyEdgeRole>;
  /** Nodes reached upstream of the roots (roots excluded). */
  upstreamNodeCount: number;
  /** Nodes reached downstream of the roots (roots excluded). */
  downstreamNodeCount: number;
  /**
   * Edge-list entries the walk visited. It is bounded by the edges incident to the traced nodes,
   * never by the size of the whole document, so it doubles as a work counter.
   */
  visits: number;
};

/**
 * Traces the dependency paths of `rootNodeIds` through `adjacency`. Unknown roots are kept as
 * roots without paths. The walk is breadth-first and iterative, so long chains never exhaust the
 * call stack, and its output order is deterministic for a given adjacency.
 */
export function traceGraphEditorDependencies(
  adjacency: GraphEditorDependencyAdjacency,
  rootNodeIds: readonly string[],
  direction: GraphEditorDependencyDirection,
): GraphEditorDependencyTrace {
  const roots = [...new Set(rootNodeIds)];
  const nodes = new Map<string, GraphEditorDependencyTraceRole>();
  const edges = new Map<string, GraphEditorDependencyEdgeRole>();
  for (const rootNodeId of roots) {
    nodes.set(rootNodeId, "root");
  }
  let visits = 0;
  let upstreamNodeCount = 0;
  let downstreamNodeCount = 0;

  const walk = (way: "upstream" | "downstream") => {
    const edgesByNodeId =
      way === "upstream" ? adjacency.incomingEdgesByNodeId : adjacency.outgoingEdgesByNodeId;
    const reached = new Set(roots);
    const queue = [...roots];
    for (let index = 0; index < queue.length; index += 1) {
      for (const edge of edgesByNodeId.get(queue[index]!) ?? []) {
        visits += 1;
        const edgeRole = edges.get(edge.id);
        edges.set(edge.id, edgeRole && edgeRole !== way ? "both" : way);
        const nextNodeId = way === "upstream" ? edge.sourceNodeId : edge.targetNodeId;
        if (reached.has(nextNodeId)) {
          continue;
        }
        reached.add(nextNodeId);
        queue.push(nextNodeId);
        const nodeRole = nodes.get(nextNodeId);
        if (nodeRole === "root") {
          continue;
        }
        nodes.set(nextNodeId, nodeRole && nodeRole !== way ? "both" : way);
        if (way === "upstream") {
          upstreamNodeCount += 1;
        } else {
          downstreamNodeCount += 1;
        }
      }
    }
  };

  if (direction !== "downstream") {
    walk("upstream");
  }
  if (direction !== "upstream") {
    walk("downstream");
  }

  return {
    direction,
    rootNodeIds: roots,
    nodes,
    edges,
    upstreamNodeCount,
    downstreamNodeCount,
    visits,
  };
}

/**
 * A short sentence for a trace, for status regions and announcements, such as
 * "Upstream of Merge: 4 nodes, 5 connections". `rootLabel` names the roots (a node label, or a
 * count for several roots).
 */
export function describeGraphEditorDependencyTrace(
  trace: Pick<GraphEditorDependencyTrace, "direction" | "nodes" | "edges" | "rootNodeIds">,
  rootLabel: string,
) {
  const heading =
    trace.direction === "upstream"
      ? "Upstream"
      : trace.direction === "downstream"
        ? "Downstream"
        : "Upstream and downstream";
  // Nodes on the paths besides the roots; a node reached both ways counts once.
  const nodeCount = trace.nodes.size - trace.rootNodeIds.length;
  return `${heading} of ${rootLabel}: ${countLabel(nodeCount, "node")}, ${countLabel(
    trace.edges.size,
    "connection",
  )}`;
}

function countLabel(count: number, noun: string) {
  return `${count.toLocaleString("en-US")} ${noun}${count === 1 ? "" : "s"}`;
}
