import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

export function CanvasConnectionValidationFixture() {
  const nodes = React.useMemo<GraphCanvasNodeData[]>(
    () => [
      {
        id: "a",
        label: "A",
        x: 48,
        y: 120,
        inputs: [{ id: "in", label: "In", type: "event" }],
        outputs: [{ id: "out", label: "Out", type: "event" }],
      },
      {
        id: "b",
        label: "B",
        x: 380,
        y: 120,
        inputs: [{ id: "in", label: "In", type: "event" }],
        outputs: [{ id: "out", label: "Out", type: "event" }],
      },
      {
        id: "c",
        label: "C",
        x: 712,
        y: 120,
        inputs: [{ id: "in", label: "In", type: "event" }],
        outputs: [{ id: "out", label: "Out", type: "event" }],
      },
      {
        // A typed input no event output may feed, for type-mismatch diagnostics.
        id: "d",
        label: "D",
        x: 380,
        y: 300,
        inputs: [{ id: "in", label: "In", type: "number" }],
      },
    ],
    [],
  );
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([
    {
      id: "a-b",
      sourceNodeId: "a",
      sourcePortId: "out",
      targetNodeId: "b",
      targetPortId: "in",
    },
  ]);

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <output aria-label="Edge count" className="mb-3 block text-sm font-medium">
        {edges.length}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onEdgesChange={setEdges}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="32rem"
      />
    </main>
  );
}
