import {
  GraphCanvas,
  type GraphCanvasNodeData,
  type GraphCanvasViewport,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { isGraphCanvasOverlayTarget } from "../react/graph-canvas/input-targets";

/**
 * A press inside an overlay the canvas opened is the overlay's (#214). React events from portaled
 * content (node and Edge menus, a host popover in a node body) bubble through the canvas's
 * handlers although the content is outside the canvas element; they must start no gesture, take
 * no capture, select nothing and trigger no canvas shortcut. jsdom has no pointer capture, so a
 * minimal one records which element holds each pointer.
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

describe("isGraphCanvasOverlayTarget", () => {
  test("content outside the container, or in a popover inside it, is an overlay", () => {
    const container = document.createElement("div");
    const inside = document.createElement("button");
    const popover = document.createElement("div");
    popover.setAttribute("popover", "auto");
    const inPopover = document.createElement("button");
    const text = document.createTextNode("item");
    inPopover.append(text);
    popover.append(inPopover);
    container.append(inside, popover);
    const portaled = document.createElement("button");
    document.body.append(container, portaled);

    expect(isGraphCanvasOverlayTarget(inside, container)).toBe(false);
    expect(isGraphCanvasOverlayTarget(container, container)).toBe(false);
    expect(isGraphCanvasOverlayTarget(portaled, container)).toBe(true);
    expect(isGraphCanvasOverlayTarget(inPopover, container)).toBe(true);
    expect(isGraphCanvasOverlayTarget(text, container)).toBe(true);
    // Not a node, or no container yet: only a popover marks an overlay.
    expect(isGraphCanvasOverlayTarget(null, container)).toBe(false);
    expect(isGraphCanvasOverlayTarget(window, container)).toBe(false);
    expect(isGraphCanvasOverlayTarget(portaled, null)).toBe(false);
    expect(isGraphCanvasOverlayTarget(inPopover, null)).toBe(true);

    container.remove();
    portaled.remove();
  });
});

const ports = {
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out" }],
};

/** A host popover in a node body: portaled, like a Radix popover or a node menu. */
function PortaledOptions({ onApply }: { onApply: () => void }) {
  return createPortal(
    <div role="dialog" aria-label="Options">
      <button type="button" onClick={onApply}>
        Apply option
      </button>
    </div>,
    document.body,
  );
}

function renderCanvas() {
  const state = {
    viewport: { x: 0, y: 0, zoom: 1 } as GraphCanvasViewport,
    selection: null as GraphEditorSelectionState | null,
    nodes: [] as GraphCanvasNodeData[],
  };
  const onApply = vi.fn();

  function Harness() {
    const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
      { id: "a", label: "A", x: 0, y: 0, ...ports },
      { id: "b", label: "B", x: 400, y: 0, ...ports },
    ]);
    state.nodes = nodes;
    return (
      <GraphCanvas
        nodes={nodes}
        edges={[]}
        showToolbar={false}
        showMiniMap={false}
        onNodesChange={setNodes}
        onViewportChange={(viewport) => {
          state.viewport = viewport;
        }}
        onSelectionStateChange={(selection) => {
          state.selection = selection;
        }}
        getNodeBodyHeight={(node) => (node.id === "b" ? 40 : 0)}
        renderNodeBody={({ node }) =>
          node.id === "b" ? <PortaledOptions onApply={onApply} /> : null
        }
      />
    );
  }

  const result = render(<Harness />);
  const surface = result.container.querySelector<HTMLElement>(
    "[data-slot='workflow-builder-surface']",
  )!;
  const header = (nodeId: string) =>
    result.container.querySelector(
      `[data-node-id='${nodeId}'] [data-slot='workflow-node-header']`,
    )!;
  /**
   * A press, a move past the click tolerance and a release, each where a browser sends it. Returns
   * the element that held the pointer during the move.
   */
  const drag = async (target: Element, pointerType: string) => {
    let captured: Element | undefined;
    await act(() => {
      fireEvent.pointerDown(target, { ...pointer(pointerType), clientX: 10, clientY: 10 });
      captured = captures.get(1);
      fireEvent.pointerMove(captures.get(1) ?? target, {
        ...pointer(pointerType),
        clientX: 40,
        clientY: 30,
      });
      fireEvent.pointerUp(captures.get(1) ?? target, {
        ...pointer(pointerType),
        clientX: 40,
        clientY: 30,
      });
      captures.delete(1);
    });
    return captured;
  };

  return { ...result, state, surface, header, drag, onApply };
}

describe("GraphCanvas overlay presses (#214)", () => {
  test.each(["mouse", "touch"])(
    "a %s press in a portaled overlay starts no pan, takes no capture and keeps the selection",
    async (pointerType) => {
      const { state, header, drag, onApply } = renderCanvas();
      await act(() => {
        fireEvent.pointerDown(header("b"), { ...pointer(pointerType) });
        fireEvent.pointerUp(header("b"), { ...pointer(pointerType) });
        captures.delete(1);
      });
      expect(state.selection?.nodeIds).toEqual(["b"]);
      const selectionBefore = state.selection;

      const item = screen.getByRole("button", { name: "Apply option" });
      expect(await drag(item, pointerType)).toBeUndefined();
      await act(() => {
        fireEvent.click(item);
      });

      expect(onApply).toHaveBeenCalledTimes(1);
      expect(state.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
      expect(state.nodes.find((node) => node.id === "b")).toMatchObject({ x: 400, y: 0 });
      // Neither cleared by an empty-canvas click nor reselected by the node under the portal.
      expect(state.selection).toBe(selectionBefore);
    },
  );

  test("keys in a portaled overlay are no canvas shortcuts", async () => {
    const { state, header } = renderCanvas();
    await act(() => {
      fireEvent.pointerDown(header("b"), pointer("mouse"));
      fireEvent.pointerUp(header("b"), pointer("mouse"));
      captures.delete(1);
    });
    const item = screen.getByRole("button", { name: "Apply option" });

    await act(() => {
      fireEvent.keyDown(item, { key: "Delete" });
      fireEvent.keyDown(item, { key: "Escape" });
    });

    expect(state.nodes.map((node) => node.id)).toEqual(["a", "b"]);
    expect(state.selection?.nodeIds).toEqual(["b"]);
  });

  test("the empty canvas keeps its own gestures: a drag pans with capture, a click clears", async () => {
    const { state, surface, header, drag } = renderCanvas();

    expect(await drag(surface, "mouse")).toBe(surface);
    expect(state.viewport).toMatchObject({ x: 30, y: 20 });

    await act(() => {
      fireEvent.pointerDown(header("a"), pointer("mouse"));
      fireEvent.pointerUp(header("a"), pointer("mouse"));
      captures.delete(1);
    });
    expect(state.selection?.nodeIds).toEqual(["a"]);
    await act(() => {
      fireEvent.pointerDown(surface, { ...pointer("mouse"), clientX: 300, clientY: 300 });
      fireEvent.pointerUp(surface, { ...pointer("mouse"), clientX: 300, clientY: 300 });
      captures.delete(1);
    });
    expect(state.selection?.nodeIds).toEqual([]);
  });
});

function pointer(pointerType: string) {
  return { button: 0, pointerId: 1, pointerType, isPrimary: true };
}
