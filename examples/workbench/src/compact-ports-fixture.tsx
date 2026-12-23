import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/**
 * Multi-port nodes with long labels, long types, badges and required ports, for the compact port
 * rows (#47). `?zoom=` selects the initial zoom.
 */
export function CompactPortsFixture() {
  const zoom = Number(new URLSearchParams(window.location.search).get("zoom") ?? 1);
  const nodes = React.useMemo<GraphCanvasNodeData[]>(
    () => [
      {
        id: "prompt",
        label: "Prompt builder",
        x: 32,
        y: 48,
        inputs: [
          { id: "prompt", label: "Prompt", type: "string", required: true },
          {
            id: "negative",
            label: "Negative prompt with an unusually long descriptive label",
            type: "string",
          },
          { id: "seed", label: "Seed", type: "number", badge: "opt" },
          {
            id: "style",
            label: "Style",
            type: { label: "Record<StyleName, StylePresetConfiguration>" },
          },
        ],
        outputs: [
          { id: "text", label: "Text", type: "string" },
          { id: "tokens", label: "Tokens", type: "number" },
        ],
      },
      {
        id: "render",
        label: "Render",
        x: 420,
        y: 48,
        inputs: [
          { id: "text", label: "Text", type: "string", required: true },
          { id: "tokens", label: "Token budget", type: "number" },
        ],
        outputs: [{ id: "image", label: "Image", type: "image" }],
      },
    ],
    [],
  );
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([]);

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <output aria-label="Edge count" className="mb-3 block text-sm font-medium">
        {edges.length}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onEdgesChange={setEdges}
        defaultViewport={{ x: 0, y: 0, zoom: Number.isFinite(zoom) && zoom > 0 ? zoom : 1 }}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="32rem"
      />
    </main>
  );
}
