import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphCanvasViewport,
  type GraphEditorAnnotation,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/**
 * The canvas toolbar at every width (#224): every toolbar action is on (find, trace, notes,
 * delete) and semantic zoom names the detail level, so a narrow canvas has more actions than
 * room. The long node label stresses the selection badge. The readout shows what the actions did.
 */
const fixtureNodes: GraphCanvasNodeData[] = [
  {
    id: "load",
    label: "Load customer records from the archive",
    x: 40,
    y: 60,
    outputs: [{ id: "rows", label: "Rows", type: "table" }],
  },
  {
    id: "clean",
    label: "Clean",
    x: 380,
    y: 60,
    inputs: [{ id: "rows", label: "Rows", type: "table" }],
    outputs: [{ id: "rows", label: "Rows", type: "table" }],
  },
];

const fixtureEdges: GraphCanvasEdge[] = [
  {
    id: "e1",
    sourceNodeId: "load",
    sourcePortId: "rows",
    targetNodeId: "clean",
    targetPortId: "rows",
  },
];

export function CanvasToolbarFixture() {
  const [nodes, setNodes] = React.useState(fixtureNodes);
  const [edges, setEdges] = React.useState(fixtureEdges);
  const [annotations, setAnnotations] = React.useState<GraphEditorAnnotation[]>([]);
  const [viewport, setViewport] = React.useState<GraphCanvasViewport>({ x: 0, y: 0, zoom: 1 });
  const [selectedNodeIds, setSelectedNodeIds] = React.useState<string[]>([]);

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
        annotations={annotations}
        onAnnotationsChange={setAnnotations}
        viewport={viewport}
        onViewportChange={setViewport}
        selectedNodeIds={selectedNodeIds}
        onSelectionStateChange={(selection) => setSelectedNodeIds([...selection.nodeIds])}
        surfaceHeight="24rem"
        showMiniMap={false}
      />
      {/* Below the canvas, so its wrapping never moves the canvas. */}
      <output aria-label="Canvas toolbar state" className="mt-3 block text-sm font-medium">
        {JSON.stringify({
          selected: selectedNodeIds,
          nodes: nodes.map(({ id }) => id),
          notes: annotations.length,
          zoom: Math.round(viewport.zoom * 100) / 100,
        })}
      </output>
    </main>
  );
}
