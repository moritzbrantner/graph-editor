import {
  GraphCanvas,
  getGraphCanvasSurfaceGesturesFromBindings,
  type GraphCanvasNodeData,
  type GraphCanvasSurfaceGestures,
  type GraphCanvasViewport,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import type { Binding } from "@moritzbrantner/input-bindings";
import * as React from "react";

/**
 * Workflow Editor's canvas input profile (workflow-editor#254) as shared input bindings: a plain
 * wheel pans horizontally, Shift+wheel vertically, Ctrl+wheel zooms; Shift, Ctrl or Cmd + drag
 * draws a marquee and a plain drag pans. A host keeps these in its input profile (with its
 * conflict checks) and derives the canvas mapping from them.
 */
const workflowCanvasBindings: Binding[] = [
  ...(["up", "down"] as const).map((direction): Binding => ({
    id: `canvas.zoom.${direction}`,
    action: "canvas.zoom",
    sequence: [{ device: "wheel", direction, modifiers: { ctrl: true } }],
  })),
  {
    id: "canvas.pan-vertical",
    action: "canvas.pan-vertical",
    sequence: [{ device: "wheel", direction: "down", modifiers: { shift: true } }],
  },
  {
    id: "canvas.pan-horizontal",
    action: "canvas.pan-horizontal",
    sequence: [{ device: "wheel", direction: "down" }],
  },
  ...(["shift", "ctrl", "meta"] as const).map((modifier): Binding => ({
    id: `canvas.marquee.${modifier}`,
    action: "canvas.marquee",
    sequence: [{ device: "mouseButton", button: 0, modifiers: { [modifier]: true } }],
  })),
  { id: "canvas.pan", action: "canvas.pan", sequence: [{ device: "mouseButton", button: 0 }] },
];

const workflowSurfaceGestures: GraphCanvasSurfaceGestures = {
  ...getGraphCanvasSurfaceGesturesFromBindings(workflowCanvasBindings, {
    "canvas.zoom": "zoom",
    "canvas.pan-vertical": "pan-y",
    "canvas.pan-horizontal": "pan-x",
    "canvas.marquee": "marquee",
    "canvas.pan": "pan",
  }),
  wheelZoom: "continuous",
};

const fixtureNodes: GraphCanvasNodeData[] = [
  { id: "a", label: "A", x: 24, y: 24, outputs: [{ id: "out", label: "Out" }] },
  { id: "b", label: "B", x: 24, y: 140, inputs: [{ id: "in", label: "In" }] },
  { id: "c", label: "C", x: 24, y: 256, outputs: [{ id: "out", label: "Out" }] },
];

/**
 * Surface gesture bindings (#191): the same canvas with the built-in mapping
 * (`?fixture=surface-gestures&mapping=default`) or with Workflow Editor's mapping derived from
 * input bindings (`?fixture=surface-gestures`). The viewport and selection are rendered for
 * browser tests.
 */
export function SurfaceGesturesFixture() {
  const mapping =
    new URLSearchParams(window.location.search).get("mapping") === "default"
      ? "default"
      : "workflow";
  const [nodes, setNodes] = React.useState(fixtureNodes);
  const [viewport, setViewport] = React.useState<GraphCanvasViewport>({ x: 0, y: 0, zoom: 1 });
  const [selection, setSelection] = React.useState<GraphEditorSelectionState>({
    nodeIds: [],
    edgeIds: [],
  });

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <div className="mb-3 flex gap-4 text-sm font-medium">
        <span>{mapping === "default" ? "Built-in mapping" : "Workflow Editor mapping"}</span>
        <output aria-label="Viewport">{JSON.stringify(viewport)}</output>
        <output aria-label="Selected nodes">{selection.nodeIds.join(",")}</output>
      </div>
      <GraphCanvas
        nodes={nodes}
        edges={[]}
        onNodesChange={setNodes}
        viewport={viewport}
        onViewportChange={setViewport}
        selectedNodeIds={selection.nodeIds}
        selectedEdgeIds={selection.edgeIds}
        onSelectionStateChange={setSelection}
        surfaceGestures={mapping === "workflow" ? workflowSurfaceGestures : undefined}
        minZoom={0.25}
        maxZoom={3}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="28rem"
      />
    </main>
  );
}
