import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  GraphNode,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

const nodeChromeGalleryPorts = {
  inputs: [{ id: "in", label: "Text", type: "string" }],
  outputs: [{ id: "out", label: "Result", type: "string" }],
};

/** Standalone node states (#49); hovered and focused are reached by real input in the browser. */
const nodeChromeGallery: Array<{
  id: string;
  title: string;
  props: Omit<React.ComponentProps<typeof GraphNode>, "node"> & {
    node?: Partial<React.ComponentProps<typeof GraphNode>["node"]>;
  };
}> = [
  { id: "idle", title: "Idle", props: { node: { status: "idle" } } },
  { id: "selected", title: "Selected", props: { selected: true } },
  { id: "error", title: "Error", props: { node: { status: "error" } } },
  { id: "warning", title: "Warning", props: { node: { status: "warning" } } },
  { id: "running", title: "Running", props: { node: { status: "running" } } },
  { id: "success", title: "Succeeded", props: { node: { status: "success" } } },
  { id: "read-only", title: "Read-only", props: { readOnly: true, inputDisabled: true } },
  {
    id: "connecting-origin",
    title: "Connecting: origin",
    props: { connectionTargets: { output: { out: { state: "origin" } } } },
  },
  {
    id: "connecting-compatible",
    title: "Connecting: compatible",
    props: { connectionTargets: { input: { in: { state: "compatible" } } } },
  },
  {
    id: "connecting-incompatible",
    title: "Connecting: incompatible",
    props: {
      connectionTargets: {
        input: {
          in: {
            state: "incompatible",
            message:
              "Cannot connect Source Count to Connecting In: the port types are incompatible.",
          },
        },
      },
    },
  },
];

/**
 * Node chrome and connection affordances (#49): a canvas with typed ports, node menus and
 * minimize controls, plus a gallery of standalone node states.
 */
export function NodeChromeFixture() {
  const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
    {
      id: "source",
      label: "Source",
      x: 32,
      y: 40,
      outputs: [
        { id: "text", label: "Text", type: "string" },
        { id: "count", label: "Count", type: "number" },
      ],
    },
    {
      id: "render",
      label: "Render",
      x: 400,
      y: 20,
      inputs: [
        { id: "text", label: "Text", type: "string" },
        { id: "budget", label: "Budget", type: "number" },
      ],
      outputs: [{ id: "image", label: "Image", type: "image" }],
    },
    {
      id: "failing",
      label: "Failing",
      status: "error",
      x: 400,
      y: 220,
      inputs: [{ id: "image", label: "Image", type: "image" }],
    },
  ]);
  const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([]);
  const [menuActions, setMenuActions] = React.useState<string[]>([]);
  const readOnly = new URLSearchParams(window.location.search).get("readonly") === "1";

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <output aria-label="Chrome state" className="mb-3 block text-sm font-medium">
        {JSON.stringify({ edges: edges.length, menuActions })}
      </output>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
        readOnly={readOnly}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="24rem"
        getNodeMenuItems={(node) => [
          {
            id: "inspect",
            label: `Inspect ${node.label}`,
            onSelect: () => setMenuActions((current) => [...current, `inspect:${node.id}`]),
          },
        ]}
      />
      <section aria-label="Node states" className="mt-6 flex flex-wrap gap-x-10 gap-y-6 pl-3">
        {nodeChromeGallery.map(({ id, title, props: { node, ...props } }) => (
          <figure key={id} data-node-state={id} className="m-0 flex flex-col gap-2">
            <figcaption className="text-xs font-medium text-muted-foreground">{title}</figcaption>
            <GraphNode
              {...props}
              node={{ id, label: title, ...nodeChromeGalleryPorts, ...node }}
              menuItems={[{ id: "inspect", label: "Inspect" }]}
              onMinimizedChange={() => undefined}
            />
          </figure>
        ))}
      </section>
    </main>
  );
}
