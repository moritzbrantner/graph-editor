import {
  createGraphCanvasWorkCounters,
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphCanvasWorkCounters,
  type GraphEditorWireTie,
  normalizeGraphEditorWireTies,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

import {
  createLargeGraphEdges,
  createLargeGraphNodes,
  createLargeGraphWireTies,
} from "./large-graph-fixtures";

/**
 * A grid (5,000 nodes, chain-connected by default) for viewport culling and work-counter checks.
 * `?nodes=`, `?edges=`, `?zoom=`, `?x=`/`?y=`, `?measurePorts=dom`, and `?virtualization=off`
 * select a scenario; the canvas's deterministic work counters are on
 * `window.graphCanvasWorkCounters`.
 */
export function LargeGraphFixture() {
  const params = new URLSearchParams(window.location.search);
  const count = Number(params.get("nodes") ?? 5000);
  const edgeCount = params.has("edges") ? Number(params.get("edges")) : undefined;
  const virtualization = params.get("virtualization") === "off" ? false : undefined;
  const measurePorts = params.get("measurePorts") === "dom" ? "dom" : undefined;
  // `?semanticZoom=off` draws full detail at every zoom, as before #160.
  const semanticZoom = params.get("semanticZoom") === "off" ? false : undefined;
  // Idempotent, because StrictMode runs state initializers twice.
  const [workCounters] = React.useState(
    () => (window.graphCanvasWorkCounters ??= createGraphCanvasWorkCounters()),
  );
  const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>(() =>
    createLargeGraphNodes(count),
  );
  const omittedEdgeId = params.get("omitEdge");
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>(() =>
    createLargeGraphEdges(count, edgeCount).filter((edge) => edge.id !== omittedEdgeId),
  );
  // `?ties=N` adds N deterministic wire ties over the downward edges (#83).
  const [wireTies, setWireTies] = React.useState<GraphEditorWireTie[]>(() =>
    createLargeGraphWireTies(edges, Number(params.get("ties") ?? 0)),
  );
  const [viewport, setViewport] = React.useState({
    x: Number(params.get("x") ?? 0),
    y: Number(params.get("y") ?? 0),
    zoom: Number(params.get("zoom") ?? 1),
  });
  const [selectedNodeIds, setSelectedNodeIds] = React.useState<string[]>([]);
  const [selectedEdgeIds, setSelectedEdgeIds] = React.useState<string[]>(() => {
    const edgeId = params.get("selectEdge");
    return edgeId ? [edgeId] : [];
  });

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <output
        aria-label="Large graph state"
        className="mb-3 block text-sm font-medium"
        data-edge-count={edges.length}
      >
        {JSON.stringify({
          selected: selectedNodeIds.length,
          selectedEdges: selectedEdgeIds,
          n0: nodes[0] ? { x: nodes[0].x, y: nodes[0].y } : null,
          e99: edges.find((edge) => edge.id === "e99") ?? null,
          viewport,
          ...(wireTies.length > 0 ? { wireTies: wireTies.slice(0, 3) } : {}),
        })}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={setNodes}
        onEdgesChange={(nextEdges) => {
          setEdges(nextEdges);
          setWireTies((current) =>
            normalizeGraphEditorWireTies(current, new Set(nextEdges.map((edge) => edge.id))),
          );
        }}
        wireTies={wireTies}
        onWireTiesChange={setWireTies}
        viewport={viewport}
        onViewportChange={setViewport}
        selectedNodeIds={selectedNodeIds}
        selectedEdgeIds={selectedEdgeIds}
        onSelectionStateChange={(selection) => {
          setSelectedNodeIds([...selection.nodeIds]);
          setSelectedEdgeIds([...selection.edgeIds]);
        }}
        canvasSize={{ width: 1200, height: 640 }}
        minZoom={0.1}
        surfaceHeight="40rem"
        virtualization={virtualization}
        measurePorts={measurePorts}
        semanticZoom={semanticZoom}
        workCounters={workCounters}
      />
    </main>
  );
}

declare global {
  interface Window {
    /** Work counters of the large-graph fixture's canvas, read by browser ratchets. */
    graphCanvasWorkCounters?: GraphCanvasWorkCounters;
  }
}
