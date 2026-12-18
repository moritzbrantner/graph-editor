// oxlint-disable no-await-in-loop -- pointer gestures are dispatched in order.
import {
  GraphCanvas,
  graphConnectionDragEnterEvent,
  graphConnectionDragHoverAttribute,
  graphConnectionDragLeaveEvent,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphCanvasViewport,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

/**
 * GraphCanvas gesture ownership through pointer capture (#178, #179, #185). jsdom has no pointer
 * capture, so a minimal one records which element holds each pointer, as a browser would.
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
});

afterEach(() => {
  cleanup();
  // oxlint-disable-next-line typescript/no-explicit-any -- remove the stubs again
  const prototype = Element.prototype as any;
  delete prototype.setPointerCapture;
  delete prototype.hasPointerCapture;
  delete prototype.releasePointerCapture;
});

const ports = {
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out" }],
};

type Point = { x: number; y: number };

function renderCanvas(props: Partial<React.ComponentProps<typeof GraphCanvas>> = {}) {
  const state = {
    nodes: [] as GraphCanvasNodeData[],
    edges: [] as GraphCanvasEdge[],
    viewport: { x: 0, y: 0, zoom: 1 } as GraphCanvasViewport,
  };
  const onConnectionCancel = vi.fn();

  function Harness() {
    const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
      { id: "a", label: "A", x: 0, y: 0, ...ports },
      { id: "b", label: "B", x: 400, y: 0, ...ports },
    ]);
    const [edges, setEdges] = React.useState<GraphCanvasEdge[]>([]);
    state.nodes = nodes;
    state.edges = edges;
    return React.createElement(GraphCanvas, {
      nodes,
      edges,
      showToolbar: false,
      showMiniMap: false,
      onNodesChange(nextNodes) {
        state.nodes = nextNodes;
        setNodes(nextNodes);
      },
      onConnectionCreate(connection) {
        setEdges((current) => [...current, { id: `edge-${current.length}`, ...connection }]);
        return true;
      },
      onViewportChange(viewport) {
        state.viewport = viewport;
      },
      onConnectionCancel,
      ...props,
    });
  }

  const result = render(React.createElement(Harness));
  const surface = result.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-surface']",
  )!;
  const header = (nodeId: string) =>
    result.container.querySelector(
      `[data-node-id='${nodeId}'] [data-slot='workflow-node-header']`,
    )!;
  const preview = () =>
    result.container.querySelector("[data-slot='workflow-builder-connection-preview']");
  const position = (nodeId: string) => {
    const node = state.nodes.find((candidate) => candidate.id === nodeId)!;
    return { x: node.x, y: node.y };
  };

  const pointer = (pointerType = "mouse", pointerId = 1, isPrimary = true) => ({
    button: 0,
    pointerId,
    pointerType,
    isPrimary,
  });
  /** Pointer events go to the capturing element, as a browser retargets them. */
  const targetOf = (fallback: Element, pointerId = 1) => captures.get(pointerId) ?? fallback;
  const down = (target: Element, at: Point, options = pointer()) =>
    act(() => {
      fireEvent.pointerDown(target, { ...options, clientX: at.x, clientY: at.y });
    });
  const move = async (at: Point, options = pointer(), over: Element = surface) => {
    await act(async () => {
      fireEvent.pointerMove(targetOf(over, options.pointerId), {
        ...options,
        clientX: at.x,
        clientY: at.y,
      });
      // Dragged positions are reported once per frame.
      await new Promise((resolve) => setTimeout(resolve, 40));
    });
  };
  const up = (at: Point, options = pointer(), over: Element = surface) =>
    act(() => {
      const target = targetOf(over, options.pointerId);
      fireEvent.pointerUp(target, { ...options, clientX: at.x, clientY: at.y });
      captures.delete(options.pointerId);
    });

  return {
    ...result,
    state,
    surface,
    header,
    preview,
    position,
    pointer,
    down,
    move,
    up,
    onConnectionCancel,
  };
}

describe("GraphCanvas pointer capture", () => {
  test("a node drag keeps the pointer when it leaves the surface and something covers it (#178, #185)", async () => {
    const { surface, header, position, down, move, up } = renderCanvas();
    const outside = document.createElement("div");
    document.body.append(outside);

    await down(header("b"), { x: 10, y: 10 });
    // The pressed element holds the pointer, so a tap still clicks it.
    expect(captures.get(1)).toBe(header("b"));

    await move({ x: 40, y: 10 });
    // Past the click tolerance the surface takes over.
    expect(captures.get(1)).toBe(surface);

    // Leaving the surface, or an overlay under the pointer, no longer ends the drag.
    await act(() => {
      fireEvent.pointerLeave(surface, { pointerId: 1, pointerType: "mouse", isPrimary: true });
    });
    await move({ x: 90, y: 10 }, undefined, outside);
    await move({ x: 130, y: 70 }, undefined, outside);
    await up({ x: 130, y: 70 }, undefined, outside);

    expect(position("b")).toEqual({ x: 520, y: 60 });
    outside.remove();
  });

  test("a cancelled pointer during a connection drag drops its preview (#178)", async () => {
    const { state, preview, down, move, onConnectionCancel, pointer } = renderCanvas();
    const output = screen.getByRole("button", { name: /A.*Out/ });

    await down(output, { x: 10, y: 10 }, pointer("touch"));
    await move({ x: 60, y: 40 }, pointer("touch"));
    expect(preview()).not.toBeNull();

    await act(() => {
      fireEvent.pointerCancel(captures.get(1)!, pointer("touch"));
      captures.delete(1);
    });

    expect(preview()).toBeNull();
    expect(state.edges).toEqual([]);
    expect(onConnectionCancel).toHaveBeenCalledTimes(1);
  });

  test("a tap on an output keeps the capture on the port, so its click still starts a connection", async () => {
    const { down, up } = renderCanvas();
    const output = screen.getByRole("button", { name: /A.*Out/ });

    await down(output, { x: 10, y: 10 });
    expect(captures.get(1)).toBe(output);
    await up({ x: 11, y: 10 }, undefined, output);
  });

  test("a capture lost in the middle of a gesture ends it without a release", async () => {
    const { surface, header, position, down, move } = renderCanvas();

    await down(header("a"), { x: 10, y: 10 });
    await move({ x: 40, y: 10 });
    expect(position("a")).toEqual({ x: 30, y: 0 });

    // Another element takes the pointer: the drag ends where it was.
    await act(() => {
      captures.delete(1);
      fireEvent.lostPointerCapture(surface, { pointerId: 1 });
    });
    await move({ x: 130, y: 70 });
    expect(position("a")).toEqual({ x: 30, y: 0 });
  });

  test("a one-finger drag on the empty canvas pans; a second finger never takes it over (#179)", async () => {
    const { surface, state, pointer, down, move, up } = renderCanvas();
    const finger = pointer("touch", 1, true);
    const secondFinger = pointer("touch", 2, false);

    await down(surface, { x: 300, y: 300 }, finger);
    expect(captures.get(1)).toBe(surface);
    await move({ x: 330, y: 318 }, finger);
    expect(state.viewport).toMatchObject({ x: 30, y: 18 });

    await down(surface, { x: 100, y: 100 }, secondFinger);
    await move({ x: 0, y: 0 }, secondFinger);
    await up({ x: 0, y: 0 }, secondFinger);
    expect(state.viewport).toMatchObject({ x: 30, y: 18 });

    await move({ x: 340, y: 320 }, finger);
    await up({ x: 340, y: 320 }, finger);
    expect(state.viewport).toMatchObject({ x: 40, y: 20 });
  });

  test("a connection drag hovers marked elements by hit test, since its capture hides them", async () => {
    const hovers: string[] = [];
    const { down, move, up } = renderCanvas({
      getNodeBodyHeight: () => 40,
      renderNodeBody: ({ node }) =>
        React.createElement("div", {
          "data-testid": `${node.id}-target`,
          [graphConnectionDragHoverAttribute]: "",
          ref: (element: HTMLDivElement | null) => {
            if (!element || element.dataset.listening) return;
            element.dataset.listening = "true";
            element.addEventListener(graphConnectionDragEnterEvent, () =>
              hovers.push(`enter ${node.id}`),
            );
            element.addEventListener(graphConnectionDragLeaveEvent, () =>
              hovers.push(`leave ${node.id}`),
            );
          },
        }),
    });
    // jsdom has no layout: the hit test reports node B's body anywhere right of x = 200.
    const hitTest = vi.fn((x: number) =>
      x > 200 ? screen.getByTestId("b-target") : document.body,
    );
    document.elementFromPoint = hitTest as unknown as typeof document.elementFromPoint;
    const output = screen.getByRole("button", { name: /A.*Out/ });

    await down(output, { x: 10, y: 10 });
    await move({ x: 120, y: 10 });
    expect(hovers).toEqual([]);
    await move({ x: 260, y: 10 });
    await move({ x: 280, y: 12 });
    expect(hovers).toEqual(["enter b"]);
    await move({ x: 120, y: 10 });
    expect(hovers).toEqual(["enter b", "leave b"]);
    await move({ x: 280, y: 12 });
    await up({ x: 280, y: 12 });
    // Released over it: the drag ends, and so does its hover.
    expect(hovers).toEqual(["enter b", "leave b", "enter b", "leave b"]);
    // @ts-expect-error -- remove the stub again
    delete document.elementFromPoint;
  });

  test("the empty canvas takes touch drags only where they start a canvas gesture (#179, #171)", () => {
    const surfaceOf = (props: Partial<React.ComponentProps<typeof GraphCanvas>>) => {
      const { surface, unmount } = renderCanvas(props);
      const owns = surface.classList.contains("touch-none");
      unmount();
      return owns;
    };

    expect(surfaceOf({})).toBe(true);
    expect(surfaceOf({ enablePan: false })).toBe(true);
    // Read-only, or neither pan nor marquee: a touch drag scrolls natively.
    expect(surfaceOf({ readOnly: true })).toBe(false);
    expect(surfaceOf({ enablePan: false, enableMarqueeSelection: false })).toBe(false);
  });
});
