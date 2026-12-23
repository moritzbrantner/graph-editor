import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/**
 * Default, compact and minimized nodes on one geometry model (#48): a connected chain whose middle
 * node can be minimized and restored, with a body so the expanded geometry differs a lot.
 */
export function NodePresentationsFixture() {
  const zoom = Number(new URLSearchParams(window.location.search).get("zoom") ?? 1);
  const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
    {
      id: "source",
      label: "Source",
      x: 32,
      y: 140,
      outputs: [
        { id: "text", label: "Text", type: "string" },
        { id: "count", label: "Count", type: "number" },
      ],
    },
    {
      id: "transform",
      label: "Transform",
      description: "Normalizes the text and counts tokens before rendering.",
      x: 420,
      y: 40,
      inputs: [
        { id: "text", label: "Text", type: "string" },
        { id: "count", label: "Count", type: "number" },
        { id: "seed", label: "Seed", type: "number" },
      ],
      outputs: [
        { id: "text", label: "Text", type: "string" },
        { id: "tokens", label: "Tokens", type: "number" },
      ],
    },
    {
      id: "join",
      label: "Join",
      variant: "compact",
      x: 860,
      y: 120,
      inputs: [
        { id: "left", label: "Left", type: "string" },
        { id: "right", label: "Right", type: "number" },
      ],
      outputs: [{ id: "joined", label: "Joined", type: "string" }],
    },
  ]);
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([
    {
      id: "e1",
      sourceNodeId: "source",
      sourcePortId: "text",
      targetNodeId: "transform",
      targetPortId: "text",
    },
    {
      id: "e2",
      sourceNodeId: "source",
      sourcePortId: "count",
      targetNodeId: "transform",
      targetPortId: "seed",
    },
    {
      id: "e3",
      sourceNodeId: "transform",
      sourcePortId: "text",
      targetNodeId: "join",
      targetPortId: "left",
    },
    {
      id: "e4",
      sourceNodeId: "transform",
      sourcePortId: "tokens",
      targetNodeId: "join",
      targetPortId: "right",
    },
  ]);

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <output aria-label="Presentation state" className="mb-3 block text-sm font-medium">
        {JSON.stringify({
          edges: edges.map(({ id }) => id),
          nodes: nodes.map(({ id, x, y, minimized }) => ({ id, x, y, minimized })),
        })}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
        defaultViewport={{ x: 0, y: 0, zoom: Number.isFinite(zoom) && zoom > 0 ? zoom : 1 }}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="32rem"
        getNodeBodyHeight={(node) => (node.id === "transform" ? 56 : 0)}
        renderNodeBody={({ node }) => (
          <p className="text-xs text-muted-foreground">{node.label} options live here.</p>
        )}
      />
    </main>
  );
}
