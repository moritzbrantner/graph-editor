// oxlint-disable no-await-in-loop -- pointer gestures are dispatched in order.
import {
  GraphCanvas,
  GraphWorkbench,
  type GraphEditorDocument,
  type GraphWorkbenchController,
  type GraphCanvasEdge,
  type GraphCanvasEdgeDrop,
  type GraphCanvasEdgeDropInput,
  type GraphCanvasEdgeDropVerdict,
  type GraphCanvasEdgeMenuItem,
  type GraphCanvasNodeData,
  type GraphCanvasWorkCounters,
  createGraphCanvasWorkCounters,
  findGraphCanvasEdgeNearPoint,
  getGraphCanvasEdgeAnchorPoint,
  getGraphCanvasEdgeCubics,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";

import {
  createLargeGraphEdges,
  createLargeGraphNodes,
} from "../../examples/workbench/src/large-graph-fixtures";

/**
 * Node-over-Edge drops and the Edge menu (#200). jsdom has no layout, so the tests read each
 * Edge's drawn path from its hit path and place the pointer on it through a mocked viewport
 * rectangle, the way a browser offsets the transformed layer by the pan.
 */
const captures = new Map<number, Element>();

beforeEach(() => {
  captures.clear();
  Element.prototype.setPointerCapture = function setPointerCapture(pointerId: number) {
    captures.set(pointerId, this);
  };
  Element.prototype.hasPointerCapture = function hasPointerCapture(pointerId: number) {
    return captures.get(pointerId) === this;
  };
  Element.prototype.releasePointerCapture = function releasePointerCapture(pointerId: number) {
    if (captures.get(pointerId) === this) captures.delete(pointerId);
  };
  // jsdom has no DragEvent; without one, drag events carry no pointer coordinates.
  globalThis.DragEvent ??= class DragEvent extends MouseEvent {} as unknown as typeof DragEvent;
  // Radix positions menus with ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  cleanup();
  // oxlint-disable-next-line typescript/no-explicit-any -- remove the stubs again
  const prototype = Element.prototype as any;
  delete prototype.setPointerCapture;
  delete prototype.hasPointerCapture;
  delete prototype.releasePointerCapture;
});

type Point = { x: number; y: number };

const ports = {
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out" }],
};
const surfaceOrigin = { x: 10, y: 20 };
const viewport = { x: 40, y: 30, zoom: 0.8 };
const baseEdges: GraphCanvasEdge[] = [
  { id: "a-b", sourceNodeId: "a", sourcePortId: "out", targetNodeId: "b", targetPortId: "in" },
];

/** The cubic segments of a drawn path (`M x y C … , … , x y [C …]`). */
function parsePath(d: string) {
  const numbers = [...d.matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map((match) => Number(match[0]));
  const segments: [Point, Point, Point, Point][] = [];
  let start = { x: numbers[0]!, y: numbers[1]! };
  for (let index = 2; index + 5 < numbers.length; index += 6) {
    const end = { x: numbers[index + 4]!, y: numbers[index + 5]! };
    segments.push([
      start,
      { x: numbers[index]!, y: numbers[index + 1]! },
      { x: numbers[index + 2]!, y: numbers[index + 3]! },
      end,
    ]);
    start = end;
  }
  return segments;
}

function renderCanvas(
  props: Partial<React.ComponentProps<typeof GraphCanvas>> = {},
  options: { onOuterDrop?: () => void } = {},
) {
  const state = { nodes: [] as GraphCanvasNodeData[] };
  const onNodesChangeEnd = vi.fn();

  function Harness() {
    const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
      { id: "a", label: "A", x: 0, y: 0, ...ports },
      { id: "b", label: "B", x: 700, y: 0, ...ports },
      { id: "c", label: "C", x: 200, y: 360, ...ports },
    ]);
    state.nodes = nodes;
    return React.createElement(
      "div",
      { onDrop: options.onOuterDrop },
      React.createElement(GraphCanvas, {
        nodes,
        edges: baseEdges,
        showToolbar: false,
        showMiniMap: false,
        viewport,
        onNodesChange(next) {
          state.nodes = next;
          setNodes(next);
        },
        onNodesChangeEnd,
        ...props,
      }),
    );
  }

  const result = render(React.createElement(Harness));
  const surface = result.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-surface']",
  )!;
  const viewportLayer = result.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-viewport']",
  )!;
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
  const hitPath = (edgeId: string) =>
    result.container.querySelector<SVGPathElement>(
      `[data-slot='workflow-builder-edge-hit'][data-edge-id='${edgeId}']`,
    )!;
  /** A graph point on the middle of an Edge's drawn path. */
  const onEdge = (edgeId: string) =>
    getGraphCanvasEdgeAnchorPoint(parsePath(hitPath(edgeId).getAttribute("d")!));
  const client = (point: Point) => ({
    clientX: surfaceOrigin.x + viewport.x + point.x * viewport.zoom,
    clientY: surfaceOrigin.y + viewport.y + point.y * viewport.zoom,
  });
  const header = (nodeId: string) =>
    result.container.querySelector<HTMLElement>(
      `[data-slot='workflow-builder-node'][data-node-id='${nodeId}'] [data-slot='workflow-node-header']`,
    )!;
  const pointer = (pointerType = "mouse") => ({
    button: 0,
    pointerId: 1,
    pointerType,
    isPrimary: true,
  });
  const targetOf = () => captures.get(1) ?? surface;
  const press = (nodeId: string, at: Point, pointerType?: string) =>
    act(() => {
      fireEvent.pointerDown(header(nodeId), { ...pointer(pointerType), ...client(at) });
    });
  const move = async (at: Point, pointerType?: string) => {
    await act(async () => {
      fireEvent.pointerMove(targetOf(), { ...pointer(pointerType), ...client(at) });
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  };
  const release = (at: Point, pointerType?: string) =>
    act(() => {
      fireEvent.pointerUp(targetOf(), { ...pointer(pointerType), ...client(at) });
    });
  const preview = () =>
    result.container.querySelector<SVGGElement>("[data-slot='workflow-builder-edge-drop-preview']");
  const hint = () =>
    result.container.querySelector<HTMLElement>("[data-slot='workflow-builder-edge-drop-hint']");
  const status = () =>
    result.container.querySelector<HTMLElement>("[data-slot='workflow-builder-edge-drop-status']");
  return {
    ...result,
    state,
    surface,
    hitPath,
    onEdge,
    client,
    press,
    move,
    release,
    preview,
    hint,
    status,
    onNodesChangeEnd,
  };
}

describe("Edge hit geometry", () => {
  test("finds the nearest drawn path within the tolerance, tied routes included", () => {
    const straight = getGraphCanvasEdgeCubics({ x: 0, y: 0 }, { x: 400, y: 0 });
    const tied = getGraphCanvasEdgeCubics({ x: 0, y: 100 }, { x: 400, y: 100 }, { x: 200, y: 300 });
    const candidates = [
      { id: "straight", cubics: straight },
      { id: "tied", cubics: tied },
    ];

    expect(findGraphCanvasEdgeNearPoint({ x: 200, y: 6 }, 8, candidates)).toMatchObject({
      edgeId: "straight",
      tested: 2,
    });
    expect(findGraphCanvasEdgeNearPoint({ x: 200, y: 20 }, 8, candidates).edgeId).toBeNull();
    // A tied Edge is hit along its detour through the tie slot, not along the direct line.
    expect(findGraphCanvasEdgeNearPoint({ x: 200, y: 296 }, 8, candidates).edgeId).toBe("tied");
    expect(findGraphCanvasEdgeNearPoint({ x: 200, y: 100 }, 8, candidates).edgeId).toBeNull();
    // The keyboard anchor is the curve's middle, or the tie slot.
    expect(getGraphCanvasEdgeAnchorPoint(straight)).toEqual({ x: 200, y: 0 });
    expect(getGraphCanvasEdgeAnchorPoint(tied)).toEqual({ x: 200, y: 300 });
  });
});

describe("GraphCanvas node drop on an Edge", () => {
  test("previews a valid insertion and hands the drop and dragged positions to the host", async () => {
    const getNodeDropOnEdge = vi.fn(
      (_input: GraphCanvasEdgeDropInput): GraphCanvasEdgeDropVerdict => ({
        valid: true,
        label: "Insert C between A and B",
        preview: { inputPortId: "in", outputPortId: "out" },
      }),
    );
    const onNodeDropOnEdge = vi.fn((_drop: GraphCanvasEdgeDrop) => true);
    const canvas = renderCanvas({ getNodeDropOnEdge, onNodeDropOnEdge });
    const target = canvas.onEdge("a-b");

    canvas.press("c", { x: 220, y: 370 });
    await canvas.move({ x: 230, y: 300 });
    expect(canvas.preview()).toBeNull();
    await canvas.move(target);

    expect(getNodeDropOnEdge).toHaveBeenCalledTimes(1);
    const input = getNodeDropOnEdge.mock.calls[0]![0];
    expect(input.edge.id).toBe("a-b");
    expect(input.item).toEqual({ type: "node", nodeId: "c" });
    expect(input.pointerType).toBe("mouse");
    expect(input.graphPoint.x).toBeCloseTo(target.x, 5);
    expect(input.graphPoint.y).toBeCloseTo(target.y, 5);
    expect(canvas.preview()?.dataset.valid).toBe("true");
    expect(canvas.preview()?.dataset.edgeId).toBe("a-b");
    expect(
      [...canvas.preview()!.querySelectorAll("[data-slot='workflow-builder-edge-drop-leg']")].map(
        (leg) => leg.getAttribute("data-leg"),
      ),
    ).toEqual(["upstream", "downstream"]);
    expect(canvas.hint()?.textContent).toContain("Insert C between A and B");
    expect(canvas.status()?.textContent).toBe("Insert C between A and B");

    // Moving along the same Edge does not ask the host again.
    await canvas.move({ x: target.x + 20, y: target.y });
    expect(getNodeDropOnEdge).toHaveBeenCalledTimes(1);

    canvas.release({ x: target.x + 20, y: target.y });
    expect(onNodeDropOnEdge).toHaveBeenCalledTimes(1);
    const drop = onNodeDropOnEdge.mock.calls[0]![0];
    expect(drop.edge.id).toBe("a-b");
    expect(drop.verdict.preview).toEqual({ inputPortId: "in", outputPortId: "out" });
    const dropped = drop.nodes?.find((node) => node.id === "c");
    expect(dropped).toBeDefined();
    expect(dropped!.x).not.toBe(200);
    // The host took the drop, so it commits the positions; the canvas does not end the move.
    expect(canvas.onNodesChangeEnd).not.toHaveBeenCalled();
    expect(canvas.preview()).toBeNull();
    expect(canvas.status()?.textContent).toBe("");
  });

  test("a refused verdict, or a drop the host leaves, is an ordinary move", async () => {
    const onNodeDropOnEdge = vi.fn((_drop: GraphCanvasEdgeDrop) => undefined);
    let verdict: GraphCanvasEdgeDropVerdict = { valid: false, label: "C has no matching input" };
    const canvas = renderCanvas({ getNodeDropOnEdge: () => verdict, onNodeDropOnEdge });
    const target = canvas.onEdge("a-b");

    canvas.press("c", { x: 220, y: 370 });
    await canvas.move(target);
    expect(canvas.preview()?.dataset.valid).toBe("false");
    expect(
      canvas.preview()?.querySelectorAll("[data-slot='workflow-builder-edge-drop-leg']"),
    ).toHaveLength(0);
    expect(canvas.hint()?.dataset.valid).toBe("false");
    expect(canvas.hint()?.textContent).toContain("C has no matching input");
    canvas.release(target);
    expect(onNodeDropOnEdge).not.toHaveBeenCalled();
    expect(canvas.onNodesChangeEnd).toHaveBeenCalledTimes(1);

    verdict = { valid: true };
    canvas.press("c", { x: target.x, y: target.y + 10 });
    await canvas.move({ x: target.x + 30, y: target.y + 40 });
    await canvas.move({ x: target.x + 30, y: target.y });
    expect(canvas.preview()?.dataset.valid).toBe("true");
    expect(canvas.hint()?.textContent).toContain("Insert into this connection");
    canvas.release({ x: target.x + 30, y: target.y });
    expect(onNodeDropOnEdge).toHaveBeenCalledTimes(1);
    expect(canvas.onNodesChangeEnd).toHaveBeenCalledTimes(2);
  });

  test("Escape and a cancelled pointer drop nothing on the Edge", async () => {
    const onNodeDropOnEdge = vi.fn(() => true);
    const canvas = renderCanvas({ getNodeDropOnEdge: () => ({ valid: true }), onNodeDropOnEdge });
    const target = canvas.onEdge("a-b");
    const root = canvas.container.querySelector<HTMLElement>("[data-slot='workflow-builder']")!;

    canvas.press("c", { x: 220, y: 370 });
    await canvas.move(target);
    expect(canvas.preview()).not.toBeNull();
    act(() => {
      fireEvent.keyDown(root, { key: "Escape" });
    });
    expect(canvas.preview()).toBeNull();
    // The rest of the drag is an ordinary move, even back over the Edge.
    await canvas.move({ x: target.x + 10, y: target.y + 60 });
    await canvas.move(target);
    expect(canvas.preview()).toBeNull();
    canvas.release(target);
    expect(onNodeDropOnEdge).not.toHaveBeenCalled();
    expect(canvas.onNodesChangeEnd).toHaveBeenCalledTimes(1);

    // The next drag is armed again; a cancelled pointer ends it without a drop.
    canvas.press("c", { x: target.x, y: target.y + 10 });
    await canvas.move({ x: target.x + 40, y: target.y + 50 });
    await canvas.move({ x: target.x + 40, y: target.y });
    expect(canvas.preview()).not.toBeNull();
    act(() => {
      fireEvent.pointerCancel(captures.get(1) ?? canvas.surface, { pointerId: 1, isPrimary: true });
    });
    expect(canvas.preview()).toBeNull();
    expect(onNodeDropOnEdge).not.toHaveBeenCalled();
  });

  test("ignores the dragged node's own Edges, multi-node drags and canvases without the seam", async () => {
    const getNodeDropOnEdge = vi.fn(() => ({ valid: true }));
    const canvas = renderCanvas({ getNodeDropOnEdge, selectedNodeIds: ["a", "c"] });
    const target = canvas.onEdge("a-b");

    // C is part of a two-node selection: the whole selection moves, nothing is inserted.
    canvas.press("c", { x: 220, y: 370 });
    await canvas.move(target);
    canvas.release(target);
    expect(getNodeDropOnEdge).not.toHaveBeenCalled();
    canvas.unmount();

    const own = renderCanvas({ getNodeDropOnEdge });
    const ownTarget = own.onEdge("a-b");
    own.press("a", { x: 20, y: 10 });
    await own.move({ x: ownTarget.x - 40, y: ownTarget.y });
    await own.move(ownTarget);
    own.release(ownTarget);
    expect(getNodeDropOnEdge).not.toHaveBeenCalled();
    own.unmount();

    const plain = renderCanvas();
    const plainTarget = plain.onEdge("a-b");
    plain.press("c", { x: 220, y: 370 });
    await plain.move(plainTarget);
    expect(plain.preview()).toBeNull();
    expect(plain.status()).toBeNull();
    plain.release(plainTarget);
    expect(plain.onNodesChangeEnd).toHaveBeenCalledTimes(1);
  });

  test("a palette payload dropped on an Edge goes to the host instead of the canvas drop", async () => {
    const getNodeDropOnEdge = vi.fn((input: GraphCanvasEdgeDropInput) =>
      input.item.type === "external" &&
      input.item.dataTransfer?.types.includes("application/x-test-template")
        ? { valid: true, label: "Insert template" }
        : null,
    );
    const onNodeDropOnEdge = vi.fn((_drop: GraphCanvasEdgeDrop) => true);
    const onOuterDrop = vi.fn();
    const canvas = renderCanvas({ getNodeDropOnEdge, onNodeDropOnEdge }, { onOuterDrop });
    const target = canvas.onEdge("a-b");
    const dataTransfer = {
      types: ["application/x-test-template"],
      getData: () => "converter",
      dropEffect: "copy",
    };

    let accepted = true;
    act(() => {
      accepted = fireEvent.dragOver(canvas.surface, { ...canvas.client(target), dataTransfer });
    });
    // A valid verdict accepts the drop (the event's default is prevented).
    expect(accepted).toBe(false);
    expect(getNodeDropOnEdge.mock.calls[0]![0].item.type).toBe("external");
    expect(canvas.preview()?.dataset.valid).toBe("true");
    // A payload is not a node yet: both ghost wires meet at the pointer.
    expect(canvas.hint()?.textContent).toContain("Insert template");

    act(() => {
      fireEvent.dragLeave(canvas.surface, { relatedTarget: null });
    });
    expect(canvas.preview()).toBeNull();

    act(() => {
      fireEvent.dragOver(canvas.surface, { ...canvas.client(target), dataTransfer });
      fireEvent.drop(canvas.surface, { ...canvas.client(target), dataTransfer });
    });
    expect(onNodeDropOnEdge).toHaveBeenCalledTimes(1);
    expect(onNodeDropOnEdge.mock.calls[0]![0].edge.id).toBe("a-b");
    expect(onNodeDropOnEdge.mock.calls[0]![0].nodes).toBeUndefined();
    expect(onOuterDrop).not.toHaveBeenCalled();
    expect(canvas.preview()).toBeNull();

    // Away from every Edge the payload is the host's ordinary canvas drop.
    act(() => {
      fireEvent.dragOver(canvas.surface, { ...canvas.client({ x: 300, y: 600 }), dataTransfer });
      fireEvent.drop(canvas.surface, { ...canvas.client({ x: 300, y: 600 }), dataTransfer });
    });
    expect(onNodeDropOnEdge).toHaveBeenCalledTimes(1);
    expect(onOuterDrop).toHaveBeenCalledTimes(1);
  });

  test("hit-tests through the edge spatial index on a culled graph", async () => {
    const counters: GraphCanvasWorkCounters = createGraphCanvasWorkCounters();
    const nodes = createLargeGraphNodes(1_000);
    const edges = createLargeGraphEdges(nodes.length, 2_000);
    const getNodeDropOnEdge = vi.fn(() => ({ valid: true }));

    function Harness() {
      const [current, setCurrent] = React.useState(nodes);
      return React.createElement(GraphCanvas, {
        nodes: current,
        edges,
        onNodesChange: setCurrent,
        viewport: { x: 0, y: 0, zoom: 1 },
        canvasSize: { width: 1200, height: 640 },
        showToolbar: false,
        showMiniMap: false,
        workCounters: counters,
        getNodeDropOnEdge,
      });
    }
    // A measured surface, so the canvas culls and keeps an edge spatial index.
    const descriptors = (["clientWidth", "clientHeight"] as const).map(
      (name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const,
    );
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => 1200,
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get: () => 640,
    });
    onTestFinished(() => {
      for (const [name, descriptor] of descriptors) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
      }
    });
    const { container } = render(React.createElement(Harness));
    const surface = container.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    expect(surface.dataset.virtualized).toBe("true");
    const firstNode = container.querySelector<HTMLElement>(
      "[data-slot='workflow-builder-node'] [data-slot='workflow-node-header']",
    )!;
    const pointer = { button: 0, pointerId: 1, pointerType: "mouse", isPrimary: true };
    act(() => {
      fireEvent.pointerDown(firstNode, { ...pointer, clientX: 40, clientY: 20 });
    });
    for (let step = 1; step <= 6; step += 1) {
      await act(async () => {
        fireEvent.pointerMove(captures.get(1) ?? surface, {
          ...pointer,
          clientX: 40 + step * 37,
          clientY: 20 + step * 23,
        });
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
    }
    act(() => {
      fireEvent.pointerUp(captures.get(1) ?? surface, { ...pointer, clientX: 300, clientY: 160 });
    });

    expect(counters.edgeHitQueries).toBe(6);
    // Each query visits a neighbourhood of the index, never every one of the graph's edges.
    expect(counters.edgeHitCandidates / counters.edgeHitQueries).toBeLessThan(edges.length / 20);
  });
});

describe("GraphCanvas Edge menu", () => {
  function renderMenuCanvas(items: GraphCanvasEdgeMenuItem[]) {
    const getEdgeMenuItems = vi.fn((_edge: GraphCanvasEdge) => items);
    return { ...renderCanvas({ getEdgeMenuItems }), getEdgeMenuItems };
  }

  test("opens from a right-click and reports the press point to the action", () => {
    const onSelect = vi.fn();
    const canvas = renderMenuCanvas([
      { id: "insert", label: "Insert node…", onSelect },
      { id: "remove", label: "Remove", destructive: true, disabled: true },
    ]);
    const target = canvas.onEdge("a-b");
    expect(canvas.hitPath("a-b").getAttribute("aria-haspopup")).toBe("menu");

    act(() => {
      fireEvent.contextMenu(canvas.hitPath("a-b"), canvas.client(target));
    });
    const menu = screen.getByRole("menu");
    expect(menu.dataset.edgeId).toBe("a-b");
    expect(screen.getByText("A · Out → B · In")).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Insert node…" }));
    });
    expect(onSelect).toHaveBeenCalledTimes(1);
    const [edge, context] = onSelect.mock.calls[0]!;
    expect(edge.id).toBe("a-b");
    expect(context.input).toBe("pointer");
    expect(context.graphPoint.x).toBeCloseTo(target.x, 5);
    expect(context.clientPoint).toEqual({
      x: canvas.client(target).clientX,
      y: canvas.client(target).clientY,
    });
  });

  test("opens from ContextMenu or Shift+F10 on a focused Edge, at the Edge's middle", () => {
    const onSelect = vi.fn();
    const canvas = renderMenuCanvas([{ id: "insert", label: "Insert node…", onSelect }]);
    const target = canvas.onEdge("a-b");
    const path = canvas.hitPath("a-b");

    act(() => {
      path.focus();
      fireEvent.keyDown(path, { key: "F10", shiftKey: true });
    });
    expect(screen.getByRole("menu")).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Insert node…" }));
    });
    const context = onSelect.mock.calls[0]![1];
    expect(context.input).toBe("keyboard");
    expect(context.graphPoint.x).toBeCloseTo(target.x, 5);
    expect(context.graphPoint.y).toBeCloseTo(target.y, 5);

    act(() => {
      fireEvent.keyDown(path, { key: "ContextMenu" });
    });
    expect(screen.getByRole("menu")).toBeTruthy();
  });

  test("opens nothing when the host offers no actions", () => {
    const canvas = renderMenuCanvas([]);
    act(() => {
      fireEvent.contextMenu(canvas.hitPath("a-b"), canvas.client(canvas.onEdge("a-b")));
    });
    expect(canvas.getEdgeMenuItems).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  test("a touch long-press opens the menu; moving first does not", async () => {
    vi.useFakeTimers();
    try {
      const canvas = renderMenuCanvas([{ id: "insert", label: "Insert node…" }]);
      const path = canvas.hitPath("a-b");
      const at = canvas.client(canvas.onEdge("a-b"));
      const touch = { pointerId: 2, pointerType: "touch", isPrimary: true, button: 0 };

      act(() => {
        fireEvent.pointerDown(path, { ...touch, ...at });
        fireEvent.pointerMove(path, { ...touch, clientX: at.clientX + 20, clientY: at.clientY });
        vi.advanceTimersByTime(800);
      });
      expect(screen.queryByRole("menu")).toBeNull();

      act(() => {
        fireEvent.pointerDown(path, { ...touch, ...at });
        vi.advanceTimersByTime(600);
      });
      expect(screen.getByRole("menu")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("GraphWorkbench node drop on an Edge", () => {
  test("a host split committed through the controller is one undo step with the move", async () => {
    const initial: GraphEditorDocument = {
      nodes: [
        { id: "a", label: "A", x: 0, y: 0, ...ports },
        { id: "b", label: "B", x: 700, y: 0, ...ports },
        { id: "c", label: "C", x: 200, y: 360, ...ports },
      ],
      edges: [...baseEdges],
      viewport: { x: 0, y: 0, zoom: 1 },
    };
    const controllerRef: { current: GraphWorkbenchController | null } = { current: null };
    const getNodeDropOnEdge = vi.fn(() => ({ valid: true }));

    function Host() {
      const [document, setDocument] = React.useState(initial);
      return (
        <GraphWorkbench
          document={document}
          nodeTemplates={[]}
          onDocumentChange={setDocument}
          renderCanvasOverlay={(controller) => {
            controllerRef.current = controller;
            return null;
          }}
          getNodeDropOnEdge={getNodeDropOnEdge}
          onNodeDropOnEdge={(drop, controller) => {
            if (drop.item.type !== "node") return false;
            const nodeId = drop.item.nodeId;
            const { edge } = drop;
            controller.actions.updateDocument({
              ...controller.document,
              nodes: drop.nodes as GraphEditorDocument["nodes"],
              edges: [
                ...controller.document.edges.filter((candidate) => candidate.id !== edge.id),
                { ...edge, id: "a-c", targetNodeId: nodeId, targetPortId: "in" },
                { ...edge, id: "c-b", sourceNodeId: nodeId, sourcePortId: "out" },
              ],
            });
            return true;
          }}
        />
      );
    }

    const { container } = render(<Host />);
    const surface = container.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    const path = container.querySelector(
      "[data-slot='workflow-builder-edge-hit'][data-edge-id='a-b']",
    )!;
    const target = getGraphCanvasEdgeAnchorPoint(parsePath(path.getAttribute("d")!));
    const header = container.querySelector(
      "[data-slot='workflow-builder-node'][data-node-id='c'] [data-slot='workflow-node-header']",
    )!;
    const pointer = { button: 0, pointerId: 1, pointerType: "mouse", isPrimary: true };

    act(() => {
      fireEvent.pointerDown(header, { ...pointer, clientX: 220, clientY: 370 });
    });
    for (const at of [{ x: 230, y: 300 }, target]) {
      await act(async () => {
        fireEvent.pointerMove(captures.get(1) ?? surface, {
          ...pointer,
          clientX: at.x,
          clientY: at.y,
        });
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
    }
    act(() => {
      fireEvent.pointerUp(captures.get(1) ?? surface, {
        ...pointer,
        clientX: target.x,
        clientY: target.y,
      });
    });

    const split = controllerRef.current!.document;
    expect(split.edges.map((edge) => edge.id).sort()).toEqual(["a-c", "c-b"]);
    expect(split.nodes.find((node) => node.id === "c")!.y).not.toBe(360);

    act(() => controllerRef.current!.actions.undo());
    const undone = controllerRef.current!.document;
    expect(undone.edges.map((edge) => edge.id)).toEqual(["a-b"]);
    expect(undone.nodes.find((node) => node.id === "c")).toMatchObject({ x: 200, y: 360 });
  });
});
