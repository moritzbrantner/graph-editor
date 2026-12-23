import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  GraphNodeDragHandle,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/** A node whose body hosts a domain control through the supported `renderNodeBody` seam. */
export function ComposedNodeBodyFixture() {
  const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
    {
      id: "source",
      label: "Source",
      x: 48,
      y: 120,
      outputs: [{ id: "out", label: "Out", type: "event" }],
    },
    {
      id: "threshold",
      label: "Threshold",
      x: 400,
      y: 96,
      inputs: [{ id: "in", label: "In", type: "event" }],
      outputs: [{ id: "out", label: "Out", type: "event" }],
    },
  ]);
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([]);
  const [values, setValues] = React.useState<Record<string, string>>({ threshold: "0.5" });
  const [controls, setControls] = React.useState({ enabled: true, mode: "above", resets: 0 });

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <output aria-label="Composed state" className="mb-3 block text-sm font-medium">
        {JSON.stringify({
          edges: edges.length,
          values,
          controls,
          nodes: nodes.map(({ id, x, y, minimized }) => ({ id, x, y, minimized })),
        })}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="32rem"
        getNodeBodyHeight={(node) => (node.id === "threshold" ? 108 : 0)}
        renderMinimizedNodeContent={({ node, readOnly }) =>
          node.id === "threshold" ? (
            <input
              aria-label={`${node.label} inline value`}
              className="h-6 w-16 rounded border px-1 text-xs"
              disabled={readOnly}
              value={values[node.id] ?? ""}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setValues((current) => ({ ...current, [node.id]: value }));
              }}
            />
          ) : null
        }
        renderNodeBody={({ node, readOnly }) => (
          // Plain controls: no event-propagation workarounds are needed (#46).
          <div className="grid gap-1.5">
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2">
                <span>Value</span>
                <input
                  aria-label={`${node.label} value`}
                  className="h-7 w-24 rounded border px-1"
                  disabled={readOnly}
                  value={values[node.id] ?? ""}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setValues((current) => ({ ...current, [node.id]: value }));
                  }}
                />
              </label>
              <GraphNodeDragHandle
                aria-label={`Move ${node.label}`}
                className="ml-auto rounded px-1.5 text-muted-foreground"
              >
                ⠿
              </GraphNodeDragHandle>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  aria-label={`${node.label} enabled`}
                  disabled={readOnly}
                  checked={controls.enabled}
                  onChange={(event) => {
                    const enabled = event.currentTarget.checked;
                    setControls((current) => ({ ...current, enabled }));
                  }}
                />
                <span>Enabled</span>
              </label>
              <select
                aria-label={`${node.label} mode`}
                className="h-6 rounded border px-1"
                disabled={readOnly}
                value={controls.mode}
                onChange={(event) => {
                  const mode = event.currentTarget.value;
                  setControls((current) => ({ ...current, mode }));
                }}
              >
                <option value="above">above</option>
                <option value="below">below</option>
              </select>
              <button
                type="button"
                className="h-6 rounded border px-1.5"
                disabled={readOnly}
                onClick={() =>
                  setControls((current) => ({ ...current, resets: current.resets + 1 }))
                }
              >
                Reset
              </button>
            </div>
            <p data-testid="threshold-note" className="truncate text-muted-foreground">
              Fires when the value crosses the threshold.
            </p>
          </div>
        )}
      />
    </main>
  );
}
