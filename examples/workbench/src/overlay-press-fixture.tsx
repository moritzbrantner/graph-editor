import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasEdgeMenuItem,
  type GraphCanvasNodeData,
  type GraphCanvasViewport,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import { Popover, PopoverContent, PopoverTrigger } from "@moritzbrantner/ui";
import * as React from "react";

/**
 * Overlays a canvas opens above the graph (#214): the node menu and the Edge menu (both portaled
 * out of the canvas), a host popover inside a node body (portaled too), a minimized node's port
 * bundle (a native popover inside the node) and the node finder. A press inside any of them is
 * the overlay's, never a canvas press; the readout shows what each item did and the selection and
 * viewport the presses must leave alone.
 */
export function OverlayPressFixture() {
  const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
    {
      id: "source",
      label: "Source",
      x: 40,
      y: 60,
      outputs: [{ id: "out", label: "Out", type: "number" }],
    },
    {
      id: "target",
      label: "Target",
      x: 420,
      y: 60,
      inputs: [{ id: "in", label: "In", type: "number" }],
    },
    {
      id: "bundle",
      label: "Bundle",
      x: 420,
      y: 260,
      minimized: true,
      inputs: [
        { id: "first", label: "First", type: "number" },
        { id: "second", label: "Second", type: "number" },
        { id: "third", label: "Third", type: "number" },
      ],
    },
  ]);
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([
    {
      id: "source-target",
      sourceNodeId: "source",
      sourcePortId: "out",
      targetNodeId: "target",
      targetPortId: "in",
    },
  ]);
  const [selection, setSelection] = React.useState<GraphEditorSelectionState>({
    nodeIds: [],
    edgeIds: [],
  });
  const [viewport, setViewport] = React.useState<GraphCanvasViewport>({ x: 0, y: 0, zoom: 1 });
  const [finderOpen, setFinderOpen] = React.useState(false);
  const [optionsOpen, setOptionsOpen] = React.useState(false);
  const [actions, setActions] = React.useState<string[]>([]);
  const record = (action: string) => setActions((current) => [...current, action]);

  const getEdgeMenuItems = (edge: GraphCanvasEdge): GraphCanvasEdgeMenuItem[] => [
    { id: "inspect", label: "Inspect connection", onSelect: () => record(`edge:${edge.id}`) },
  ];

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <button
        type="button"
        className="mb-2 rounded border px-2 py-1 text-sm"
        onClick={() => setFinderOpen(true)}
      >
        Open finder
      </button>
      <output aria-label="Overlay state" className="mb-3 block text-sm font-medium">
        {JSON.stringify({
          actions,
          selection: [...selection.nodeIds, ...selection.edgeIds],
          viewport,
          edges: edges.length,
        })}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
        onSelectionStateChange={setSelection}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        onViewportChange={setViewport}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="30rem"
        nodeFinderOpen={finderOpen}
        onNodeFinderOpenChange={setFinderOpen}
        getNodeMenuItems={(node) => [
          {
            id: "inspect",
            label: `Inspect ${node.label}`,
            onSelect: () => record(`node:${node.id}`),
          },
        ]}
        getEdgeMenuItems={getEdgeMenuItems}
        getNodeBodyHeight={(node) => (node.id === "target" ? 44 : 0)}
        renderNodeBody={({ node }) =>
          node.id === "target" ? (
            <div className="px-3 py-2">
              <Popover open={optionsOpen} onOpenChange={setOptionsOpen}>
                <PopoverTrigger className="rounded border px-2 py-1 text-xs">
                  Options
                </PopoverTrigger>
                <PopoverContent className="w-40 p-2" aria-label="Target options">
                  <button
                    type="button"
                    className="w-full rounded border px-2 py-1 text-left text-sm"
                    onClick={() => {
                      record(`popover:${node.id}`);
                      setOptionsOpen(false);
                    }}
                  >
                    Apply option
                  </button>
                </PopoverContent>
              </Popover>
            </div>
          ) : null
        }
      />
    </main>
  );
}
