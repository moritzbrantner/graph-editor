import type { GraphEditorGroupCollapseProjection } from "../../core";
import type { GraphCanvasEdge, GraphCanvasNodeData } from "./types";

/** How an Edge is coloured and described. */

export function getGraphCanvasEdgeStatusColor(status: GraphCanvasEdge["status"]) {
  if (status === "error") {
    return "var(--destructive)";
  }
  if (status === "success") {
    return "var(--success)";
  }
  if (status === "running") {
    return "var(--info)";
  }
  return undefined;
}

/** How a boundary Edge meets collapsed groups (#162), for its accessible description. */
export function describeGraphCanvasCollapsedEdge(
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
export function describeEdgeEndpoints(
  edge: GraphCanvasEdge,
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
) {
  return `${describeGraphCanvasEndpoint(nodeById, edge.sourceNodeId, edge.sourcePortId, "output")} → ${describeGraphCanvasEndpoint(nodeById, edge.targetNodeId, edge.targetPortId, "input")}`;
}

/** Accessible description of a tied edge: its full endpoints and the tie routing it. */
export function describeTiedEdge(
  edge: GraphCanvasEdge,
  tieId: string,
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>,
) {
  return `${describeEdgeEndpoints(edge, nodeById)}, routed through wire tie ${tieId}`;
}
