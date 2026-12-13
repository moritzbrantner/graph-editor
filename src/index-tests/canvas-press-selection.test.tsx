// oxlint-disable no-await-in-loop -- pointer gestures are dispatched in order.
import {
  GraphCanvas,
  type GraphCanvasNodeData,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test } from "vitest";

afterEach(cleanup);

const ports = {
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out" }],
};

type Modifiers = { ctrlKey?: boolean; shiftKey?: boolean };
type Point = { x: number; y: number };

/**
 * GraphCanvas press selection (#176, #177). Browsers follow every pointer press with
 * compatibility mouse events, so these gestures dispatch both, as a real mouse does.
 */
function renderCanvas(props: Partial<React.ComponentProps<typeof GraphCanvas>> = {}) {
  const state = {
    nodes: [] as GraphCanvasNodeData[],
    selection: { nodeIds: [], edgeIds: [] } as GraphEditorSelectionState,
  };

  function Harness() {
    const [nodes, setNodes] = React.useState<GraphCanvasNodeData[]>([
      { id: "a", label: "A", x: 0, y: 0, ...ports },
      { id: "b", label: "B", x: 400, y: 0, ...ports },
      { id: "c", label: "C", x: 0, y: 400, ...ports },
    ]);
    const [selection, setSelection] = React.useState<GraphEditorSelectionState>({
      nodeIds: [],
      edgeIds: [],
    });
    state.nodes = nodes;
    state.selection = selection;
    return React.createElement(GraphCanvas, {
      nodes,
      edges: [],
      selectedNodeIds: selection.nodeIds,
      selectedEdgeIds: selection.edgeIds,
      showToolbar: false,
      showMiniMap: false,
      onNodesChange(nextNodes) {
        state.nodes = nextNodes;
        setNodes(nextNodes);
      },
      onSelectionStateChange(next) {
        state.selection = next;
        setSelection(next);
      },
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

  /** One mouse gesture: pointer events, each followed by its compatibility mouse event. */
  const gesture = async (target: Element, to: Point | null, modifiers: Modifiers = {}) => {
    const from = { clientX: 10, clientY: 10 };
    const end = to ? { clientX: to.x, clientY: to.y } : from;
    const pointer = { button: 0, pointerId: 1, pointerType: "mouse", ...modifiers };
    // Each event is its own act scope, so React commits between them as it does for discrete
    // browser events: a handler sees the selection the previous event of the press committed.
    fireEvent.pointerDown(target, { ...pointer, ...from });
    fireEvent.mouseDown(target, { button: 0, ...modifiers, ...from });
    if (to) {
      fireEvent.pointerMove(surface, { ...pointer, ...end });
      fireEvent.mouseMove(surface, { ...modifiers, ...end });
      // Dragged positions are reported once per frame.
      await act(() => new Promise((resolve) => setTimeout(resolve, 40)));
    }
    fireEvent.pointerUp(surface, { ...pointer, ...end });
    fireEvent.mouseUp(surface, { button: 0, ...modifiers, ...end });
    fireEvent.click(target, { button: 0, detail: 1, ...modifiers, ...end });
  };
  const selectedNodes = () => [...state.selection.nodeIds].sort();
  const position = (nodeId: string) => {
    const node = state.nodes.find((candidate) => candidate.id === nodeId)!;
    return { x: node.x, y: node.y };
  };
  return { ...result, state, surface, header, gesture, selectedNodes, position };
}

describe("GraphCanvas press selection", () => {
  test("ctrl-click toggles a node once per press (#176)", async () => {
    const { header, gesture, selectedNodes } = renderCanvas();

    await gesture(header("a"), null);
    expect(selectedNodes()).toEqual(["a"]);
    await gesture(header("b"), null, { ctrlKey: true });
    expect(selectedNodes()).toEqual(["a", "b"]);
    await gesture(header("c"), null, { shiftKey: true });
    expect(selectedNodes()).toEqual(["a", "b", "c"]);
    await gesture(header("a"), null, { ctrlKey: true });
    expect(selectedNodes()).toEqual(["b", "c"]);
  });

  test("dragging one node of a multi-selection moves and keeps the whole selection (#176)", async () => {
    const { header, gesture, selectedNodes, position } = renderCanvas();
    await gesture(header("a"), null);
    await gesture(header("b"), null, { ctrlKey: true });

    await gesture(header("b"), { x: 130, y: 70 });

    expect(position("a")).toEqual({ x: 120, y: 60 });
    expect(position("b")).toEqual({ x: 520, y: 60 });
    expect(position("c")).toEqual({ x: 0, y: 400 });
    expect(selectedNodes()).toEqual(["a", "b"]);
  });

  test("dragging by the title button keeps the selection its click would replace", async () => {
    const { header, gesture, selectedNodes, position } = renderCanvas();
    await gesture(header("a"), null);
    await gesture(header("b"), null, { ctrlKey: true });

    await gesture(screen.getByRole("button", { name: "B" }), { x: 130, y: 70 });

    expect(position("a")).toEqual({ x: 120, y: 60 });
    expect(selectedNodes()).toEqual(["a", "b"]);

    // Keyboard activation of the title button (`detail` 0) still selects the node alone.
    fireEvent.click(screen.getByRole("button", { name: "A" }), { detail: 0 });
    expect(selectedNodes()).toEqual(["a"]);
  });

  test("a click without movement on part of a multi-selection narrows it to that node", async () => {
    const { header, gesture, selectedNodes, position } = renderCanvas();
    await gesture(header("a"), null);
    await gesture(header("b"), null, { ctrlKey: true });

    await gesture(header("b"), null);

    expect(selectedNodes()).toEqual(["b"]);
    expect(position("b")).toEqual({ x: 400, y: 0 });
  });

  test("clicking the empty canvas clears the selection; panning it does not (#177)", async () => {
    const { header, surface, gesture, selectedNodes } = renderCanvas();
    await gesture(header("a"), null);
    await gesture(header("b"), null, { ctrlKey: true });

    await gesture(surface, { x: 120, y: 90 });
    expect(selectedNodes()).toEqual(["a", "b"]);

    // Jitter within the click tolerance is still a click.
    await gesture(surface, { x: 12, y: 11 });
    expect(selectedNodes()).toEqual([]);
  });

  test("a modifier marquee from the empty canvas still selects instead of clearing", async () => {
    const { header, surface, gesture, selectedNodes } = renderCanvas();
    await gesture(header("a"), null);

    // A shift press that never moves is an empty extend marquee: it keeps the selection.
    await gesture(surface, null, { shiftKey: true });
    expect(selectedNodes()).toEqual(["a"]);
  });

  test("a read-only canvas still selects by press and clears by an empty-canvas click", async () => {
    const { header, surface, gesture, selectedNodes, position } = renderCanvas({
      readOnly: true,
    });

    await gesture(header("a"), { x: 130, y: 70 });
    expect(selectedNodes()).toEqual(["a"]);
    expect(position("a")).toEqual({ x: 0, y: 0 });

    await gesture(surface, null);
    expect(selectedNodes()).toEqual([]);
  });

  test("without pointer events, mouse events alone still select and toggle", async () => {
    const { header, selectedNodes } = renderCanvas();
    const click = async (nodeId: string, modifiers: Modifiers = {}) => {
      fireEvent.mouseDown(header(nodeId), { button: 0, clientX: 10, clientY: 10, ...modifiers });
      fireEvent.mouseUp(header(nodeId), { button: 0, clientX: 10, clientY: 10, ...modifiers });
    };

    await click("a");
    await click("b", { ctrlKey: true });
    expect(selectedNodes()).toEqual(["a", "b"]);
    await click("b", { ctrlKey: true });
    expect(selectedNodes()).toEqual(["a"]);
  });
});
