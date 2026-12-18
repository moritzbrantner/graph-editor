import {
  GraphCanvas,
  type GraphCanvasDetailLevel,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphCanvasViewport,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/**
 * Semantic zoom (#160): a mixed graph with composed bodies, inline port content, a minimized, a
 * compact and an error node. `?zoom=` sets the initial zoom; `?semanticZoom=off` draws full detail
 * at every zoom (the behavior before #160), for before/after comparisons.
 */
const fixtureNodes: GraphCanvasNodeData[] = [
  {
    id: "load",
    label: "Load dataset",
    kind: "source",
    x: 40,
    y: 60,
    outputs: [
      { id: "rows", label: "Rows", type: "table" },
      { id: "schema", label: "Schema", type: "json" },
    ],
  },
  {
    id: "filter",
    label: "Filter rows",
    kind: "transform",
    description: "Keeps rows above the threshold.",
    x: 440,
    y: 40,
    inputs: [
      { id: "rows", label: "Rows", type: "table" },
      { id: "schema", label: "Schema", type: "json" },
    ],
    outputs: [{ id: "rows", label: "Rows", type: "table" }],
  },
  {
    id: "enrich",
    label: "Enrich",
    kind: "transform",
    minimized: true,
    x: 440,
    y: 420,
    inputs: [{ id: "rows", label: "Rows", type: "table" }],
    outputs: [{ id: "rows", label: "Rows", type: "table" }],
  },
  {
    id: "merge",
    label: "Merge",
    variant: "compact",
    x: 860,
    y: 120,
    inputs: [
      { id: "left", label: "Left", type: "table" },
      { id: "right", label: "Right", type: "table" },
    ],
    outputs: [{ id: "rows", label: "Rows", type: "table" }],
  },
  {
    id: "validate",
    label: "Validate",
    kind: "check",
    status: "error",
    x: 860,
    y: 340,
    inputs: [{ id: "rows", label: "Rows", type: "table" }],
    outputs: [{ id: "report", label: "Report", type: "json" }],
  },
  {
    id: "publish",
    label: "Publish",
    kind: "sink",
    tone: "success",
    x: 1260,
    y: 160,
    inputs: [
      { id: "rows", label: "Rows", type: "table" },
      { id: "report", label: "Report", type: "json" },
    ],
  },
];

const fixtureEdges: GraphCanvasEdge[] = [
  {
    id: "e1",
    sourceNodeId: "load",
    sourcePortId: "rows",
    targetNodeId: "filter",
    targetPortId: "rows",
  },
  {
    id: "e2",
    sourceNodeId: "load",
    sourcePortId: "rows",
    targetNodeId: "enrich",
    targetPortId: "rows",
  },
  {
    id: "e3",
    sourceNodeId: "filter",
    sourcePortId: "rows",
    targetNodeId: "merge",
    targetPortId: "left",
  },
  {
    id: "e4",
    sourceNodeId: "enrich",
    sourcePortId: "rows",
    targetNodeId: "merge",
    targetPortId: "right",
  },
  {
    id: "e5",
    sourceNodeId: "merge",
    sourcePortId: "rows",
    targetNodeId: "validate",
    targetPortId: "rows",
  },
  {
    id: "e6",
    sourceNodeId: "merge",
    sourcePortId: "rows",
    targetNodeId: "publish",
    targetPortId: "rows",
  },
];

const bodyHeight = 64;

export function SemanticZoomFixture() {
  const params = new URLSearchParams(window.location.search);
  const initialZoom = Number(params.get("zoom") ?? 1);
  const semanticZoom = params.get("semanticZoom") === "off" ? false : undefined;
  const [nodes, setNodes] = React.useState(fixtureNodes);
  const [edges, setEdges] = React.useState(fixtureEdges);
  const [threshold, setThreshold] = React.useState("0.5");
  const [viewport, setViewport] = React.useState<GraphCanvasViewport>({
    x: 0,
    y: 0,
    zoom: Number.isFinite(initialZoom) && initialZoom > 0 ? initialZoom : 1,
  });
  const [selectedNodeIds, setSelectedNodeIds] = React.useState<string[]>([]);
  const [levels, setLevels] = React.useState<GraphCanvasDetailLevel[]>([]);
  const [documentEdits, setDocumentEdits] = React.useState(0);

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <output aria-label="Semantic zoom state" className="mb-3 block text-sm font-medium">
        {JSON.stringify({
          viewport,
          selected: selectedNodeIds,
          edges: edges.map(({ id }) => id),
          levels,
          documentEdits,
          threshold,
        })}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={(next) => {
          setNodes(next);
          setDocumentEdits((count) => count + 1);
        }}
        onEdgesChange={(next) => {
          setEdges(next);
          setDocumentEdits((count) => count + 1);
        }}
        viewport={viewport}
        onViewportChange={setViewport}
        selectedNodeIds={selectedNodeIds}
        onSelectionStateChange={(selection) => setSelectedNodeIds([...selection.nodeIds])}
        onDetailLevelChange={(level) => setLevels((current) => [...current, level])}
        semanticZoom={semanticZoom}
        // The fit target: fitting this mixed graph lands at overview detail.
        canvasSize={{ width: 900, height: 480 }}
        minZoom={0.3}
        surfaceHeight="36rem"
        showMiniMap={false}
        showPortColumnHeaders={false}
        getNodeBodyHeight={(node) => (node.id === "filter" ? bodyHeight : 0)}
        renderNodeBody={({ node, readOnly }) => (
          <label className="flex items-center gap-2">
            <span>Threshold</span>
            <input
              aria-label={`${node.label} threshold`}
              className="h-7 w-20 rounded border px-1"
              disabled={readOnly}
              value={threshold}
              onChange={(event) => setThreshold(event.currentTarget.value)}
            />
          </label>
        )}
        renderPortContent={({ node, port, direction }) =>
          node.id === "publish" && direction === "input" ? (
            <span data-slot="fixture-port-content" className="truncate text-muted-foreground">
              {port.label} (required)
            </span>
          ) : null
        }
      />
    </main>
  );
}
