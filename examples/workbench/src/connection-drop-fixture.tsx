import {
  GraphCanvas,
  type GraphCanvasConnectionDrop,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/** Pan and zoom away from the defaults, so a wrong graph point shows. */
const fixtureViewport = { x: 30, y: 40, zoom: 0.75 };

/**
 * Contextual create from a released connection drag (#193): a wire released over the empty canvas
 * creates a node at the release point and connects it in one edit, the host-side half of the
 * "drag a port into space, pick a node" loop. A release on a node body is only recorded. The last
 * drop and the drop count are rendered for browser tests.
 */
export function ConnectionDropFixture() {
  const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
    {
      id: "source",
      label: "Source",
      x: 0,
      y: 0,
      outputs: [{ id: "out", label: "Out", type: "event" }],
    },
    {
      id: "sink",
      label: "Sink",
      x: 40,
      y: 260,
      inputs: [{ id: "in", label: "In", type: "event" }],
    },
  ]);
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([]);
  const [drops, setDrops] = React.useState<GraphCanvasConnectionDrop[]>([]);

  const handleDrop = (drop: GraphCanvasConnectionDrop) => {
    setDrops((current) => [...current, drop]);
    if (drop.target !== "canvas" || drop.operation !== "create") {
      return false;
    }
    const nodeId = `created-${nodes.length}`;
    setNodes((current) => [
      ...current,
      {
        id: nodeId,
        label: `Created ${current.length}`,
        x: Math.round(drop.graphPoint.x),
        y: Math.round(drop.graphPoint.y),
        inputs: [{ id: "in", label: "In", type: "event" }],
      },
    ]);
    setEdges((current) => [
      ...current,
      {
        id: `${drop.endpoint.nodeId}-${nodeId}`,
        sourceNodeId: drop.endpoint.nodeId,
        sourcePortId: drop.endpoint.portId,
        targetNodeId: nodeId,
        targetPortId: "in",
      },
    ]);
    return true;
  };

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <div className="mb-3 flex gap-4 text-sm font-medium">
        <output aria-label="Edge count">{edges.length}</output>
        <output aria-label="Drop count">{drops.length}</output>
        <output aria-label="Last connection drop" className="sr-only">
          {drops.length > 0 ? JSON.stringify(drops.at(-1)) : ""}
        </output>
      </div>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
        defaultViewport={fixtureViewport}
        onConnectionDrop={handleDrop}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="28rem"
      />
    </main>
  );
}
