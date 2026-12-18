// oxlint-disable no-await-in-loop -- pointer gestures are dispatched in order.
import {
  GraphCanvas,
  GraphWorkbench,
  type GraphCanvasConnectionDrop,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphEditorDocument,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

/**
 * `onConnectionDrop` (#193): a connection or rewire drag released away from any port it could
 * connect to. jsdom has neither layout nor pointer capture, so the tests stand in for both: a
 * minimal capture, a hit test (`document.elementFromPoint`) and the viewport's client rectangle,
 * which a browser offsets by the pan.
 */
const captures = new Map<number, Element>();
let hit: (x: number, y: number) => Element | null = () => null;

beforeEach(() => {
  captures.clear();
  hit = () => null;
  Element.prototype.setPointerCapture = function setPointerCapture(pointerId: number) {
    captures.set(pointerId, this);
  };
  Element.prototype.hasPointerCapture = function hasPointerCapture(pointerId: number) {
    return captures.get(pointerId) === this;
  };
  Element.prototype.releasePointerCapture = function releasePointerCapture(pointerId: number) {
    if (captures.get(pointerId) === this) captures.delete(pointerId);
  };
  document.elementFromPoint = ((x: number, y: number) =>
    hit(x, y)) as typeof document.elementFromPoint;
});

afterEach(() => {
  cleanup();
  // oxlint-disable-next-line typescript/no-explicit-any -- remove the stubs again
  const prototype = Element.prototype as any;
  delete prototype.setPointerCapture;
  delete prototype.hasPointerCapture;
  delete prototype.releasePointerCapture;
  // @ts-expect-error -- remove the stub again
  delete document.elementFromPoint;
});

const ports = {
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out" }],
};

type Point = { x: number; y: number };

/** Surface origin in client pixels, and a non-default pan and zoom. */
const surfaceOrigin = { x: 10, y: 20 };
const viewport = { x: -120, y: 60, zoom: 1.5 };

function renderCanvas(props: Partial<React.ComponentProps<typeof GraphCanvas>> = {}) {
  const state = { edges: [] as GraphCanvasEdge[] };
  const onConnectionCancel = vi.fn();
  const onConnectionDrop = vi.fn<(drop: GraphCanvasConnectionDrop) => boolean | void>();

  function Harness() {
    const nodes = React.useMemo<GraphCanvasNodeData[]>(
      () => [
        { id: "a", label: "A", x: 0, y: 0, ...ports },
        { id: "b", label: "B", x: 400, y: 0, ...ports },
      ],
      [],
    );
    const [edges, setEdges] = React.useState<GraphCanvasEdge[]>(props.edges ?? []);
    state.edges = edges;
    return React.createElement(GraphCanvas, {
      nodes,
      showToolbar: false,
      showMiniMap: false,
      viewport,
      onConnectionCancel,
      onConnectionDrop,
      ...props,
      edges,
      onEdgesChange(nextEdges) {
        state.edges = nextEdges;
        setEdges(nextEdges);
      },
    });
  }

  const result = render(React.createElement(Harness));
  const surface = result.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-surface']",
  )!;
  const viewportLayer = result.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-viewport']",
  )!;
  // As in a browser: the transformed layer's top-left corner is the surface origin plus the pan.
  viewportLayer.getBoundingClientRect = () =>
    ({
      left: surfaceOrigin.x + viewport.x,
      top: surfaceOrigin.y + viewport.y,
      x: surfaceOrigin.x + viewport.x,
      y: surfaceOrigin.y + viewport.y,
      width: 0,
      height: 0,
      right: 0,
      bottom: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  const node = (nodeId: string) =>
    result.container.querySelector<HTMLElement>(
      `[data-slot='workflow-builder-node'][data-node-id='${nodeId}']`,
    )!;
  const port = (nodeId: string, direction: "input" | "output") =>
    node(nodeId).querySelector<HTMLElement>(
      `[data-slot='workflow-node-port'][data-port-direction='${direction}']`,
    )!;
  const preview = () =>
    result.container.querySelector("[data-slot='workflow-builder-connection-preview']");

  const pointer = (pointerType = "mouse") => ({
    button: 0,
    pointerId: 1,
    pointerType,
    isPrimary: true,
  });
  const targetOf = (fallback: Element) => captures.get(1) ?? fallback;
  const down = (target: Element, at: Point, options = pointer()) =>
    act(() => {
      fireEvent.pointerDown(target, { ...options, clientX: at.x, clientY: at.y });
    });
  const move = async (at: Point, options = pointer()) => {
    await act(async () => {
      fireEvent.pointerMove(targetOf(surface), { ...options, clientX: at.x, clientY: at.y });
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  };
  const up = (at: Point, options = pointer()) =>
    act(() => {
      fireEvent.pointerUp(targetOf(surface), { ...options, clientX: at.x, clientY: at.y });
      captures.delete(1);
    });
  /** Drags from `from` to `to`, releasing at `to`. */
  const drag = async (from: Element, to: Point, options = pointer()) => {
    await down(from, { x: 40, y: 40 }, options);
    await move({ x: (40 + to.x) / 2, y: (40 + to.y) / 2 }, options);
    await move(to, options);
    await up(to, options);
  };
  const toGraph = (client: Point) => ({
    x: (client.x - surfaceOrigin.x - viewport.x) / viewport.zoom,
    y: (client.y - surfaceOrigin.y - viewport.y) / viewport.zoom,
  });

  return {
    ...result,
    state,
    surface,
    viewportLayer,
    node,
    port,
    preview,
    pointer,
    down,
    move,
    up,
    drag,
    toGraph,
    onConnectionCancel,
    onConnectionDrop,
  };
}

describe("GraphCanvas onConnectionDrop", () => {
  test("reports a new drag released over the empty canvas in graph coordinates at pan and zoom", async () => {
    const canvas = renderCanvas();
    hit = () => canvas.viewportLayer;

    await canvas.drag(canvas.port("a", "output"), { x: 310, y: 245 });

    expect(canvas.onConnectionDrop).toHaveBeenCalledTimes(1);
    expect(canvas.onConnectionDrop).toHaveBeenCalledWith({
      operation: "create",
      endpoint: { nodeId: "a", portId: "out", direction: "output" },
      target: "canvas",
      clientPoint: { x: 310, y: 245 },
      graphPoint: canvas.toGraph({ x: 310, y: 245 }),
      pointerType: "mouse",
    });
    expect(canvas.toGraph({ x: 310, y: 245 })).toEqual({ x: 280, y: 110 });
    // Not taken: the drag is cancelled as before, preview included.
    expect(canvas.onConnectionCancel).toHaveBeenCalledTimes(1);
    expect(canvas.preview()).toBeNull();
    expect(canvas.state.edges).toEqual([]);
  });

  test("a host that takes the drop suppresses onConnectionCancel; the preview still clears", async () => {
    const canvas = renderCanvas();
    canvas.onConnectionDrop.mockReturnValue(true);
    hit = () => canvas.surface;

    await canvas.drag(canvas.port("a", "output"), { x: 200, y: 300 }, canvas.pointer("touch"));

    expect(canvas.onConnectionDrop).toHaveBeenCalledWith(
      expect.objectContaining({ target: "canvas", pointerType: "touch" }),
    );
    expect(canvas.onConnectionCancel).not.toHaveBeenCalled();
    expect(canvas.preview()).toBeNull();
  });

  test("a release on a node body reports the node; inside a group frame reports the group", async () => {
    const canvas = renderCanvas({
      groups: [{ id: "g", label: "Group", nodeIds: ["a", "b"] }],
    });
    hit = () => canvas.node("b").querySelector("[data-slot='workflow-node-header']");

    await canvas.drag(canvas.port("a", "output"), { x: 300, y: 80 });
    expect(canvas.onConnectionDrop).toHaveBeenLastCalledWith(
      expect.objectContaining({ target: "node", nodeId: "b" }),
    );

    hit = () =>
      canvas.container.querySelector("[data-slot='workflow-builder-group'][data-group-id='g']");
    await canvas.drag(canvas.port("a", "output"), { x: 300, y: 120 });
    expect(canvas.onConnectionDrop).toHaveBeenLastCalledWith(
      expect.objectContaining({ target: "canvas", groupId: "g" }),
    );
  });

  test("a release on a matching port connects or refuses, but never reports a drop", async () => {
    const isConnectionValid = vi.fn(() => ({ valid: true as const }));
    const canvas = renderCanvas({ isConnectionValid });
    hit = () => canvas.port("b", "input");

    await canvas.drag(canvas.port("a", "output"), { x: 300, y: 80 });
    expect(canvas.state.edges).toHaveLength(1);

    isConnectionValid.mockReturnValue({ valid: false, reason: "cycle" } as never);
    await canvas.drag(canvas.port("a", "output"), { x: 300, y: 80 });
    expect(canvas.state.edges).toHaveLength(1);
    expect(canvas.onConnectionDrop).not.toHaveBeenCalled();
  });

  test("a tap, a release outside the canvas, Escape and a cancelled pointer report no drop", async () => {
    const canvas = renderCanvas();
    const outside = document.createElement("div");
    document.body.append(outside);
    hit = () => canvas.surface;

    // A tap on the output stays within the click tolerance (click-to-connect).
    await canvas.down(canvas.port("a", "output"), { x: 40, y: 40 });
    await canvas.up({ x: 41, y: 40 });

    hit = () => outside;
    await canvas.drag(canvas.port("a", "output"), { x: 900, y: 900 });
    expect(canvas.onConnectionCancel).toHaveBeenCalled();

    hit = () => canvas.surface;
    await canvas.down(canvas.port("a", "output"), { x: 40, y: 40 });
    await canvas.move({ x: 200, y: 200 });
    await act(() => {
      fireEvent.keyDown(canvas.surface, { key: "Escape" });
    });
    await canvas.up({ x: 200, y: 200 });

    await canvas.down(canvas.port("a", "output"), { x: 40, y: 40 }, canvas.pointer("touch"));
    await canvas.move({ x: 200, y: 200 }, canvas.pointer("touch"));
    await act(() => {
      fireEvent.pointerCancel(captures.get(1)!, canvas.pointer("touch"));
      captures.delete(1);
    });

    expect(canvas.onConnectionDrop).not.toHaveBeenCalled();
    expect(canvas.preview()).toBeNull();
    outside.remove();
  });

  test("a rewired endpoint reports the attached end; taking the drop keeps the Edge", async () => {
    const edge: GraphCanvasEdge = {
      id: "a-b",
      sourceNodeId: "a",
      sourcePortId: "out",
      targetNodeId: "b",
      targetPortId: "in",
    };
    const canvas = renderCanvas({ edges: [edge], selectedEdgeId: "a-b" });
    hit = () => canvas.surface;
    const handle = (end: "source" | "target") =>
      screen.getByLabelText(`Rewire ${end} for connection a-b`);

    canvas.onConnectionDrop.mockReturnValueOnce(true);
    await canvas.drag(handle("target"), { x: 250, y: 300 });
    expect(canvas.onConnectionDrop).toHaveBeenLastCalledWith(
      expect.objectContaining({
        operation: "rewire",
        endpoint: { nodeId: "a", portId: "out", direction: "output" },
        edge,
        target: "canvas",
      }),
    );
    expect(canvas.state.edges).toEqual([edge]);

    // Not taken: the dragged source detaches as before, and the drop names the target input.
    await canvas.drag(handle("source"), { x: 250, y: 300 });
    expect(canvas.onConnectionDrop).toHaveBeenLastCalledWith(
      expect.objectContaining({
        operation: "rewire",
        endpoint: { nodeId: "b", portId: "in", direction: "input" },
      }),
    );
    expect(canvas.state.edges).toEqual([]);
  });
});

describe("GraphWorkbench onConnectionDrop", () => {
  test("passes the drop and the controller, so a host creates and connects in one edit", async () => {
    const document: GraphEditorDocument = {
      nodes: [{ id: "a", label: "A", x: 0, y: 0, ...ports }],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    };
    const onDocumentChange = vi.fn();
    const { container } = render(
      <GraphWorkbench
        document={document}
        nodeTemplates={[]}
        onDocumentChange={onDocumentChange}
        onConnectionDrop={(drop, controller) => {
          const current = controller.document;
          controller.actions.updateDocument(
            {
              ...current,
              nodes: [...current.nodes, { id: "new", label: "New", ...drop.graphPoint, ...ports }],
              edges: [
                ...current.edges,
                {
                  id: "a-new",
                  sourceNodeId: drop.endpoint.nodeId,
                  sourcePortId: drop.endpoint.portId,
                  targetNodeId: "new",
                  targetPortId: "in",
                },
              ],
            },
            { history: true },
          );
          return true;
        }}
      />,
    );
    const surface = container.querySelector("[data-slot='workflow-builder-surface']")!;
    hit = () => surface;
    const output = container.querySelector(
      "[data-slot='workflow-node-port'][data-port-direction='output']",
    )!;

    await act(() => {
      fireEvent.pointerDown(output, { button: 0, pointerId: 1, clientX: 40, clientY: 40 });
    });
    for (const x of [120, 240]) {
      await act(async () => {
        fireEvent.pointerMove(captures.get(1) ?? surface, {
          pointerId: 1,
          clientX: x,
          clientY: 90,
        });
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
    }
    await act(() => {
      fireEvent.pointerUp(captures.get(1) ?? surface, { pointerId: 1, clientX: 240, clientY: 90 });
    });

    const next = onDocumentChange.mock.lastCall?.[0] as GraphEditorDocument;
    expect(next.nodes.map((node) => [node.id, node.x, node.y])).toEqual([
      ["a", 0, 0],
      ["new", 240, 90],
    ]);
    expect(next.edges).toEqual([expect.objectContaining({ id: "a-new", targetNodeId: "new" })]);
  });
});
