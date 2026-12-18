import {
  GraphCanvas,
  type GraphCanvasEdge,
  type GraphCanvasEdgeDrop,
  type GraphCanvasEdgeDropInput,
  type GraphCanvasEdgeDropVerdict,
  type GraphCanvasEdgeMenuItem,
  type GraphCanvasNodeData,
  type GraphEditorWireTie,
} from "@moritzbrantner/graph-editor";
import * as React from "react";

/** Pan and zoom away from the defaults, so wrong hit geometry or graph points show. */
const fixtureViewport = { x: 30, y: 20, zoom: 0.75 };
const paletteDragType = "application/x-edge-insert-template";

type GraphCanvasPoint = { x: number; y: number };
type Port = { id: string; label: string; type: string };
type Template = { id: string; label: string; inputs: Port[]; outputs: Port[] };
type PortPair = { inputPortId: string; outputPortId: string };

/** Templates the palette offers; each also has one free instance on the canvas. */
const templates: Template[] = [
  {
    id: "double",
    label: "Double",
    inputs: [{ id: "in", label: "In", type: "number" }],
    outputs: [{ id: "out", label: "Out", type: "number" }],
  },
  {
    id: "trim",
    label: "Trim",
    inputs: [{ id: "in", label: "In", type: "text" }],
    outputs: [{ id: "out", label: "Out", type: "text" }],
  },
  {
    id: "add",
    label: "Add",
    inputs: [
      { id: "left", label: "Left", type: "number" },
      { id: "right", label: "Right", type: "number" },
    ],
    outputs: [{ id: "sum", label: "Sum", type: "number" }],
  },
  {
    id: "stringify",
    label: "Stringify",
    inputs: [{ id: "in", label: "In", type: "number" }],
    outputs: [{ id: "out", label: "Text", type: "text" }],
  },
];

const initialNodes: GraphCanvasNodeData[] = [
  {
    id: "number",
    label: "Number",
    x: 0,
    y: 0,
    outputs: [{ id: "value", label: "Value", type: "number" }],
  },
  {
    id: "display",
    label: "Display",
    x: 700,
    y: 140,
    inputs: [{ id: "in", label: "In", type: "number" }],
  },
  {
    id: "text",
    label: "Text",
    x: 0,
    y: 300,
    outputs: [{ id: "value", label: "Value", type: "text" }],
  },
  {
    id: "log",
    label: "Log",
    x: 700,
    y: 300,
    inputs: [{ id: "in", label: "In", type: "text" }],
  },
  ...templates.map((template, index) => ({
    id: template.id,
    label: template.label,
    x: index * 270,
    y: 560,
    inputs: template.inputs,
    outputs: template.outputs,
  })),
];

const initialEdges: GraphCanvasEdge[] = [
  {
    id: "number-display",
    sourceNodeId: "number",
    sourcePortId: "value",
    targetNodeId: "display",
    targetPortId: "in",
  },
  {
    id: "text-log",
    sourceNodeId: "text",
    sourcePortId: "value",
    targetNodeId: "log",
    targetPortId: "in",
  },
];

/** The text Edge is routed through a wire tie, so its hit geometry is the tied detour. */
const initialWireTies: GraphEditorWireTie[] = [
  { id: "tie-text", edgeIds: ["text-log"], x: 480, y: 440 },
];

type Choice = {
  edge: GraphCanvasEdge;
  /** The node to insert, or the template to create at `graphPoint`. */
  nodeId?: string;
  template?: Template;
  pairs: PortPair[];
  clientPoint: GraphCanvasPoint;
  graphPoint: GraphCanvasPoint;
};

/**
 * Inserting a node into a connection (#200): drag a node, or a palette template, onto an Edge.
 * The host validates with its own rule: the node needs an input of the Edge's source type and an
 * output of its target type. One pair previews its ghost wires; several pairs (Add) preview
 * without ports and ask at the drop; none (Stringify into a number Edge) previews as refused. The
 * Edge menu (right-click, long-press, ContextMenu or Shift+F10) offers the same insertion from the
 * keyboard. Readouts expose the document for browser tests.
 */
export function EdgeInsertFixture() {
  const [nodes, setNodes] = React.useState(initialNodes);
  const [edges, setEdges] = React.useState(initialEdges);
  const [wireTies, setWireTies] = React.useState(initialWireTies);
  const [choice, setChoice] = React.useState<Choice | null>(null);
  const [drops, setDrops] = React.useState(0);
  const draggedTemplateRef = React.useRef<Template | null>(null);
  const nodeById = React.useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  /** The Edge's source and target port types, from the nodes it connects. */
  const getEdgeTypes = (edge: GraphCanvasEdge) => ({
    source: nodeById.get(edge.sourceNodeId)?.outputs?.find((port) => port.id === edge.sourcePortId)
      ?.type,
    target: nodeById.get(edge.targetNodeId)?.inputs?.find((port) => port.id === edge.targetPortId)
      ?.type,
  });

  /** The host's own rule: every input of the source type paired with every output of the target type. */
  const getPortPairs = (
    edge: GraphCanvasEdge,
    ports: {
      inputs?: readonly { id: string; type?: unknown }[];
      outputs?: readonly { id: string; type?: unknown }[];
    },
  ) => {
    const types = getEdgeTypes(edge);
    return (ports.inputs ?? [])
      .filter((input) => input.type === types.source)
      .flatMap((input) =>
        (ports.outputs ?? [])
          .filter((output) => output.type === types.target)
          .map((output) => ({ inputPortId: input.id, outputPortId: output.id })),
      );
  };

  const getVerdict = (
    edge: GraphCanvasEdge,
    label: string,
    pairs: PortPair[],
  ): GraphCanvasEdgeDropVerdict => {
    const types = getEdgeTypes(edge);
    if (pairs.length === 0) {
      return {
        valid: false,
        label: `${label} needs a ${String(types.source)} input and a ${String(types.target)} output`,
      };
    }
    if (pairs.length > 1) {
      return { valid: true, label: `Insert ${label}: choose its ports on drop` };
    }
    return { valid: true, label: `Insert ${label}`, preview: pairs[0] };
  };

  const getNodeDropOnEdge = (input: GraphCanvasEdgeDropInput) => {
    if (input.item.type === "node") {
      const node = nodeById.get(input.item.nodeId);
      return node ? getVerdict(input.edge, node.label, getPortPairs(input.edge, node)) : null;
    }
    // During dragover only the payload type is readable; the dragged template is remembered.
    const template = draggedTemplateRef.current;
    if (!template || !input.item.dataTransfer?.types.includes(paletteDragType)) {
      return null;
    }
    return getVerdict(input.edge, template.label, getPortPairs(input.edge, template));
  };

  /** Splits `edge` through `nodeId`'s ports as one edit (and adds the node, when it is new). */
  const split = (
    edge: GraphCanvasEdge,
    nodeId: string,
    pair: PortPair,
    nextNodes: GraphCanvasNodeData[],
  ) => {
    setNodes(nextNodes);
    setEdges((current) => [
      ...current.filter((candidate) => candidate.id !== edge.id),
      {
        id: `${edge.sourceNodeId}-${nodeId}`,
        sourceNodeId: edge.sourceNodeId,
        sourcePortId: edge.sourcePortId,
        targetNodeId: nodeId,
        targetPortId: pair.inputPortId,
      },
      {
        id: `${nodeId}-${edge.targetNodeId}`,
        sourceNodeId: nodeId,
        sourcePortId: pair.outputPortId,
        targetNodeId: edge.targetNodeId,
        targetPortId: edge.targetPortId,
      },
    ]);
    setWireTies((current) =>
      current
        .map((tie) => ({ ...tie, edgeIds: tie.edgeIds.filter((edgeId) => edgeId !== edge.id) }))
        .filter((tie) => tie.edgeIds.length > 0),
    );
  };

  const createFromTemplate = (template: Template, at: GraphCanvasPoint, current = nodes) => {
    const id = `${template.id}-${current.length}`;
    return {
      id,
      nodes: [
        ...current,
        {
          id,
          label: template.label,
          x: Math.round(at.x),
          y: Math.round(at.y),
          inputs: template.inputs,
          outputs: template.outputs,
        },
      ],
    };
  };

  const commitChoice = (current: Choice, pair: PortPair) => {
    setChoice(null);
    if (current.template) {
      const created = createFromTemplate(current.template, current.graphPoint);
      split(current.edge, created.id, pair, created.nodes);
    } else if (current.nodeId) {
      split(current.edge, current.nodeId, pair, nodes);
    }
  };

  const onNodeDropOnEdge = (drop: GraphCanvasEdgeDrop) => {
    setDrops((count) => count + 1);
    const nextNodes = drop.nodes ?? nodes;
    const { item } = drop;
    if (item.type === "node") {
      const node = nextNodes.find((candidate) => candidate.id === item.nodeId);
      const pairs = node ? getPortPairs(drop.edge, node) : [];
      if (!node || pairs.length === 0) {
        return false;
      }
      if (pairs.length > 1) {
        // Ambiguous: keep the move and ask at the drop point; the canvas never guesses.
        setNodes(nextNodes);
        setChoice({
          edge: drop.edge,
          nodeId: node.id,
          pairs,
          clientPoint: drop.clientPoint,
          graphPoint: drop.graphPoint,
        });
        return true;
      }
      split(drop.edge, node.id, pairs[0]!, nextNodes);
      return true;
    }
    const templateId = item.dataTransfer?.getData(paletteDragType);
    const template = templates.find((candidate) => candidate.id === templateId);
    const pairs = template ? getPortPairs(drop.edge, template) : [];
    if (!template || pairs.length === 0) {
      return false;
    }
    if (pairs.length > 1) {
      setChoice({
        edge: drop.edge,
        template,
        pairs,
        clientPoint: drop.clientPoint,
        graphPoint: drop.graphPoint,
      });
      return true;
    }
    const created = createFromTemplate(template, drop.graphPoint);
    split(drop.edge, created.id, pairs[0]!, created.nodes);
    return true;
  };

  /** The keyboard path: the Edge menu lists every template that fits the connection. */
  const getEdgeMenuItems = (edge: GraphCanvasEdge): GraphCanvasEdgeMenuItem[] => [
    ...templates.map((template) => {
      const pairs = getPortPairs(edge, template);
      return {
        id: `insert-${template.id}`,
        label: `Insert ${template.label}`,
        disabled: pairs.length === 0,
        onSelect: (
          _edge: GraphCanvasEdge,
          context: { clientPoint: GraphCanvasPoint; graphPoint: GraphCanvasPoint },
        ) => {
          if (pairs.length === 1) {
            const created = createFromTemplate(template, context.graphPoint);
            split(edge, created.id, pairs[0]!, created.nodes);
          } else {
            setChoice({
              edge,
              template,
              pairs,
              clientPoint: context.clientPoint,
              graphPoint: context.graphPoint,
            });
          }
        },
      };
    }),
    {
      id: "delete",
      label: "Delete connection",
      destructive: true,
      onSelect: () =>
        setEdges((current) => current.filter((candidate) => candidate.id !== edge.id)),
    },
  ];

  return (
    <main className="min-h-screen bg-background p-4 text-foreground">
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="font-medium">Palette</span>
        {templates.map((template) => (
          <span
            key={template.id}
            draggable
            data-template-id={template.id}
            className="cursor-grab rounded border bg-card px-2 py-1"
            onDragStart={(event) => {
              draggedTemplateRef.current = template;
              event.dataTransfer.setData(paletteDragType, template.id);
              event.dataTransfer.effectAllowed = "copy";
            }}
            onDragEnd={() => {
              draggedTemplateRef.current = null;
            }}
          >
            {template.label}
          </span>
        ))}
        <output aria-label="Edges" className="sr-only">
          {edges
            .map((edge) => edge.id)
            .sort()
            .join(" ")}
        </output>
        <output aria-label="Node count" className="sr-only">
          {nodes.length}
        </output>
        <output aria-label="Edge drop count" className="sr-only">
          {drops}
        </output>
      </div>
      <GraphCanvas
        nodes={nodes}
        edges={edges}
        wireTies={wireTies}
        onWireTiesChange={setWireTies}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
        defaultViewport={fixtureViewport}
        getNodeDropOnEdge={getNodeDropOnEdge}
        onNodeDropOnEdge={onNodeDropOnEdge}
        getEdgeMenuItems={getEdgeMenuItems}
        showMiniMap={false}
        showToolbar={false}
        surfaceHeight="36rem"
      />
      {choice ? (
        <div
          role="dialog"
          aria-label="Choose ports"
          className="fixed z-50 grid gap-1 rounded-md border bg-popover p-2 text-sm shadow-md"
          style={{ left: choice.clientPoint.x, top: choice.clientPoint.y }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setChoice(null);
            }
          }}
        >
          {choice.pairs.map((pair, index) => (
            <button
              key={`${pair.inputPortId}-${pair.outputPortId}`}
              type="button"
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- the choice opens on purpose
              autoFocus={index === 0}
              className="rounded px-2 py-1 text-left hover:bg-accent"
              onClick={() => commitChoice(choice, pair)}
            >
              {`Through ${pair.inputPortId} → ${pair.outputPortId}`}
            </button>
          ))}
          <button
            type="button"
            className="rounded px-2 py-1 text-left"
            onClick={() => setChoice(null)}
          >
            Cancel
          </button>
        </div>
      ) : null}
    </main>
  );
}
