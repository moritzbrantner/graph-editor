import {
  GraphWorkbench,
  type GraphEditorDocument,
  type GraphEditorEdge,
  type GraphEditorNode,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/**
 * GraphWorkbench toolbar zoom and Fit view (#206) on a chain-connected grid of any size. The
 * scenario is in the query: `?nodes=` and `?columns=` shape the grid, `?minZoom=`/`?maxZoom=` set
 * the workbench's zoom limits, and `?x=`/`?y=`/`?zoom=` the starting viewport. The first two
 * nodes form a group, and the first connection runs through a wire tie above and left of the
 * grid, so Fit view has to include both. The state line is read by browser tests.
 */
const spacing = { x: 420, y: 240 };

function readNumber(params: URLSearchParams, name: string, fallback: number) {
  const value = Number(params.get(name));
  return params.has(name) && Number.isFinite(value) ? value : fallback;
}

function createFixtureDocument(params: URLSearchParams): GraphEditorDocument {
  const count = Math.max(2, Math.floor(readNumber(params, "nodes", 3)));
  const columns = Math.max(1, Math.floor(readNumber(params, "columns", 1)));
  const nodes: GraphEditorNode[] = Array.from({ length: count }, (_, index) => ({
    id: `n${index}`,
    label: `Step ${index + 1}`,
    x: (index % columns) * spacing.x,
    y: Math.floor(index / columns) * spacing.y,
    inputs: index > 0 ? [{ id: "in", label: "In", type: "event" }] : [],
    outputs: index < count - 1 ? [{ id: "out", label: "Out", type: "event" }] : [],
  }));
  const edges: GraphEditorEdge[] = nodes.slice(1).map((node, index) => ({
    id: `e${index}`,
    sourceNodeId: `n${index}`,
    sourcePortId: "out",
    targetNodeId: node.id,
    targetPortId: "in",
  }));
  return {
    nodes,
    edges,
    groups: [{ id: "first-steps", label: "First steps", nodeIds: ["n0", "n1"] }],
    wireTies: [{ id: "tie", edgeIds: ["e0"], x: -160, y: -120 }],
    viewport: {
      x: readNumber(params, "x", 40),
      y: readNumber(params, "y", 40),
      zoom: readNumber(params, "zoom", 1),
    },
  };
}

export function WorkbenchViewportFixture() {
  const [params] = React.useState(() => new URLSearchParams(window.location.search));
  const [document, setDocument] = React.useState(() => createFixtureDocument(params));
  const minZoom = params.has("minZoom") ? readNumber(params, "minZoom", 0.5) : undefined;
  const maxZoom = params.has("maxZoom") ? readNumber(params, "maxZoom", 1.75) : undefined;

  return (
    <main className="flex h-dvh flex-col gap-2 bg-background p-2 text-foreground">
      <output aria-label="Workbench viewport state" className="block text-xs">
        {JSON.stringify({ nodes: document.nodes.length, viewport: document.viewport })}
      </output>
      <GraphWorkbench
        className="min-h-0 flex-1"
        document={document}
        onDocumentChange={setDocument}
        minZoom={minZoom}
        maxZoom={maxZoom}
        showMiniMap={false}
      />
    </main>
  );
}
