import type { GraphCanvasEdge } from "./types";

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
