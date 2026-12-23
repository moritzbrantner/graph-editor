"use client";

import * as React from "react";

import {
  createGraphEditorDocumentContext,
  describeGraphEditorDependencyTrace,
  type GraphEditorDocument,
  traceGraphEditorDependencies,
} from "../../../core";
import type { GraphCanvasDependencyTrace, GraphCanvasNodeData, GraphCanvasProps } from "../types";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";

export type GraphCanvasDependencyTraceModel = ReturnType<typeof useGraphCanvasDependencyTrace>;

/**
 * Dependency trace (#161): controllable roots and direction, and the traced nodes and Edges.
 */
export function useGraphCanvasDependencyTrace({
  dependencyTrace,
  defaultDependencyTrace,
  onDependencyTraceChange,
  nodes,
  edges,
  nodeById,
  workRef,
}: Pick<
  GraphCanvasProps,
  "dependencyTrace" | "defaultDependencyTrace" | "onDependencyTraceChange" | "nodes" | "edges"
> & {
  nodeById: ReadonlyMap<string, GraphCanvasNodeData>;
  workRef: GraphCanvasRuntime["workRef"];
}) {
  // Dependency trace (#161): controllable roots and direction; the walk reads the document
  // context's edge lists, built only while a trace is shown.
  const [internalDependencyTrace, setInternalDependencyTrace] = React.useState(
    defaultDependencyTrace ?? null,
  );
  const requestedTrace = dependencyTrace === undefined ? internalDependencyTrace : dependencyTrace;
  const changeDependencyTrace = (next: GraphCanvasDependencyTrace | null) => {
    if (dependencyTrace === undefined) {
      setInternalDependencyTrace(next);
    }
    onDependencyTraceChange?.(next);
  };
  // Roots as a key, so a node drag (new node objects, same ids) never retraces.
  const traceRootKey = requestedTrace
    ? requestedTrace.nodeIds.filter((nodeId) => nodeById.has(nodeId)).join("\u0000")
    : "";
  const traceDirection = requestedTrace?.direction ?? "upstream";
  const traceActive = traceRootKey !== "";
  const traceAdjacency = React.useMemo(
    () => {
      if (!traceActive) {
        return null;
      }
      const work = workRef.current;
      if (work) {
        work.nodeScans += 1;
        work.edgeScans += 1;
      }
      return createGraphEditorDocumentContext({ nodes, edges } as unknown as GraphEditorDocument);
    },
    // Topology lives in `edges`; moving nodes never changes it. The node list only scopes which
    // edges count, so its length (an added or removed node) is enough to rebuild on.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [traceActive, edges, nodes.length],
  );
  const traceResult = React.useMemo(() => {
    if (!traceAdjacency || !traceRootKey) {
      return null;
    }
    const trace = traceGraphEditorDependencies(
      traceAdjacency,
      traceRootKey.split("\u0000"),
      traceDirection,
    );
    const work = workRef.current;
    if (work) {
      work.dependencyTraces += 1;
      work.dependencyTraceVisits += trace.visits;
    }
    return trace;
  }, [traceAdjacency, traceDirection, traceRootKey]);
  const traceDescription = traceResult
    ? describeGraphEditorDependencyTrace(
        traceResult,
        traceResult.rootNodeIds.length === 1
          ? (nodeById.get(traceResult.rootNodeIds[0]!)?.label ?? traceResult.rootNodeIds[0]!)
          : `${traceResult.rootNodeIds.length} nodes`,
      )
    : "";
  return { changeDependencyTrace, traceActive, traceDirection, traceResult, traceDescription };
}
