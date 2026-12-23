// oxlint-disable no-await-in-loop -- keys are dispatched one event at a time.
import {
  GraphCanvas,
  type GraphCanvasNodeData,
  type GraphCanvasViewport,
  type GraphEditorAnnotation,
  type GraphEditorAnnotationChange,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { isGraphCanvasOverlayTarget } from "../react/graph-canvas/input-targets";

/**
 * Canvas notes in `GraphCanvas` (#218): one change per completed gesture or key, gestures owned
 * by the interaction controller, and the in-place editor as an overlay (#214). jsdom has no
 * pointer capture, so a minimal one records which element holds each pointer.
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

const nodes: GraphCanvasNodeData[] = [
  { id: "a", label: "Alpha", x: 0, y: 0, outputs: [{ id: "out", label: "Out" }] },
  { id: "b", label: "Beta", x: 400, y: 0, inputs: [{ id: "in", label: "In" }] },
];

const initialNotes: GraphEditorAnnotation[] = [
  { id: "n1", text: "First line\nSecond line", x: 0, y: 200, width: 200, height: 100 },
];

function renderCanvas(
  props: Partial<React.ComponentProps<typeof GraphCanvas>> & { editable?: boolean } = {},
) {
  const { editable = true, ...canvasProps } = props;
  const state = {
    viewport: { x: 0, y: 0, zoom: 1 } as GraphCanvasViewport,
    selection: null as GraphEditorSelectionState | null,
    notes: initialNotes,
    changes: [] as GraphEditorAnnotationChange[],
  };

  function Harness() {
    const [notes, setNotes] = React.useState(initialNotes);
    state.notes = notes;
    return (
      <GraphCanvas
        nodes={nodes}
        edges={[]}
        showMiniMap={false}
        annotations={notes}
        onAnnotationsChange={
          editable
            ? (next, change) => {
                state.changes.push(change);
                setNotes(next);
              }
            : undefined
        }
        onViewportChange={(viewport) => {
          state.viewport = viewport;
        }}
        onSelectionStateChange={(selection) => {
          state.selection = selection;
        }}
        {...canvasProps}
      />
    );
  }

  const result = render(<Harness />);
  const note = (id: string) =>
    result.container.querySelector<HTMLElement>(
      `[data-slot='workflow-builder-annotation'][data-annotation-id='${id}']`,
    );
  const body = (id: string) =>
    note(id)!.querySelector<HTMLElement>("[data-slot='workflow-builder-annotation-body']")!;
  const editor = () =>
    result.container.querySelector<HTMLTextAreaElement>(
      "[data-slot='workflow-builder-annotation-editor']",
    );
  const drag = async (target: Element, to: { x: number; y: number }) => {
    await act(() => {
      fireEvent.pointerDown(target, { ...pointer(), clientX: 10, clientY: 10 });
      for (let step = 1; step <= 3; step += 1) {
        fireEvent.pointerMove(captures.get(1) ?? target, {
          ...pointer(),
          clientX: 10 + (to.x * step) / 3,
          clientY: 10 + (to.y * step) / 3,
        });
      }
      fireEvent.pointerUp(captures.get(1) ?? target, {
        ...pointer(),
        clientX: 10 + to.x,
        clientY: 10 + to.y,
      });
      captures.delete(1);
    });
  };
  return { ...result, state, note, body, editor, drag };
}

describe("GraphCanvas notes (#218)", () => {
  test("a note drag is one move, owned by the note: no pan and no marquee", async () => {
    const { state, body, drag, note } = renderCanvas();
    await drag(body("n1"), { x: 30, y: 20 });
    expect(state.changes).toEqual([{ type: "move", annotationId: "n1", x: 30, y: 220 }]);
    expect(state.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(note("n1")!.getAttribute("data-x")).toBe("30");

    const handle = note("n1")!.querySelector("[data-slot='workflow-builder-annotation-resize']")!;
    await drag(handle, { x: 40, y: -10 });
    expect(state.changes.at(-1)).toEqual({
      type: "resize",
      annotationId: "n1",
      width: 240,
      height: 90,
    });
    // A tap is no move.
    await drag(body("n1"), { x: 1, y: 1 });
    expect(state.changes).toHaveLength(2);
  });

  test("Escape during a note drag restores it and commits nothing", async () => {
    const { state, body, note } = renderCanvas();
    await act(() => {
      fireEvent.pointerDown(body("n1"), { ...pointer(), clientX: 10, clientY: 10 });
      fireEvent.pointerMove(captures.get(1)!, { ...pointer(), clientX: 60, clientY: 10 });
    });
    expect(note("n1")!.getAttribute("data-x")).toBe("50");
    await act(() => {
      fireEvent.keyDown(body("n1"), { key: "Escape" });
      fireEvent.pointerUp(captures.get(1) ?? body("n1"), { ...pointer(), clientX: 60 });
    });
    expect(note("n1")!.getAttribute("data-x")).toBe("0");
    expect(state.changes).toEqual([]);
  });

  test("keys on a focused note move, resize, edit and delete it, one change each", async () => {
    const { state, body, editor, note } = renderCanvas();
    body("n1").focus();
    // Each key is its own event, as in a browser.
    for (const init of [
      { key: "ArrowRight" },
      { key: "ArrowDown", altKey: true },
      { key: "ArrowLeft", shiftKey: true },
    ]) {
      await act(() => {
        fireEvent.keyDown(body("n1"), init);
      });
    }
    expect(state.changes).toEqual([
      { type: "move", annotationId: "n1", x: 10, y: 200 },
      { type: "move", annotationId: "n1", x: 10, y: 201 },
      { type: "resize", annotationId: "n1", width: 190, height: 100 },
    ]);

    await act(() => {
      fireEvent.keyDown(body("n1"), { key: "Enter" });
    });
    expect(document.activeElement).toBe(editor());
    // The editor is an overlay: keys typed there are no canvas shortcuts.
    await act(() => {
      fireEvent.keyDown(editor()!, { key: "Delete" });
      fireEvent.change(editor()!, { target: { value: "Rewritten" } });
      fireEvent.keyDown(editor()!, { key: "Enter", ctrlKey: true });
    });
    expect(editor()).toBeNull();
    expect(state.changes.at(-1)).toEqual({ type: "edit", annotationId: "n1", text: "Rewritten" });

    await act(() => {
      fireEvent.keyDown(body("n1"), { key: "F2" });
    });
    await act(() => {
      fireEvent.change(editor()!, { target: { value: "Discarded" } });
      fireEvent.keyDown(editor()!, { key: "Escape" });
    });
    expect(editor()).toBeNull();
    expect(state.notes[0]?.text).toBe("Rewritten");

    const count = state.changes.length;
    await act(() => {
      fireEvent.keyDown(body("n1"), { key: "Delete" });
    });
    expect(state.changes).toHaveLength(count + 1);
    expect(note("n1")).toBeNull();
    expect(
      document.querySelector("[data-slot='workflow-builder-annotation-status']")?.textContent,
    ).toBe("Deleted note “Rewritten”.");
  });

  test("a press in the open editor starts no canvas gesture", async () => {
    const { state, body, editor } = renderCanvas();
    await act(() => {
      fireEvent.doubleClick(body("n1"));
    });
    const textarea = editor()!;
    expect(
      isGraphCanvasOverlayTarget(
        textarea,
        textarea.closest("[data-slot='workflow-builder-surface']"),
      ),
    ).toBe(true);
    await act(() => {
      fireEvent.pointerDown(textarea, { ...pointer(), clientX: 10, clientY: 10 });
      fireEvent.pointerMove(captures.get(1) ?? textarea, {
        ...pointer(),
        clientX: 80,
        clientY: 60,
      });
      fireEvent.pointerUp(captures.get(1) ?? textarea, { ...pointer(), clientX: 80, clientY: 60 });
    });
    expect(captures.size).toBe(0);
    expect(state.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(state.changes).toEqual([]);
    // Leaving the field saves only a changed text.
    await act(() => {
      fireEvent.blur(textarea);
    });
    expect(state.changes).toEqual([]);
  });

  test("Add note attaches a new note beside the selected node and opens its editor", async () => {
    const { state, editor, container } = renderCanvas({ selectedNodeIds: ["b"] });
    await act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Add note" }));
    });
    expect(state.changes).toHaveLength(1);
    const change = state.changes[0]!;
    expect(change.type).toBe("create");
    if (change.type === "create") {
      expect(change.annotation.attachedTo).toEqual({ type: "node", id: "b" });
      expect(change.annotation.x).toBeGreaterThan(400);
      expect(change.annotation.y).toBe(0);
    }
    expect(document.activeElement).toBe(editor());
    expect(container.querySelectorAll("[data-slot='workflow-builder-annotation']")).toHaveLength(2);
  });

  test("read-only notes render without controls, and disabled notes do not render", () => {
    const readOnly = renderCanvas({ editable: false });
    expect(readOnly.note("n1")).not.toBeNull();
    expect(
      readOnly.container.querySelector("[data-slot='workflow-builder-annotation-controls']"),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Add note" })).toBeNull();
    readOnly.unmount();

    const disabled = renderCanvas({ enableAnnotations: false });
    expect(
      disabled.container.querySelector("[data-slot='workflow-builder-annotation']"),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Add note" })).toBeNull();
  });

  test("a note attached to a hidden node is hidden with it, and a note is named by its text", () => {
    const { note, body } = renderCanvas({
      annotations: [
        { ...initialNotes[0]!, attachedTo: { type: "node", id: "a" } },
        { id: "n2", text: "", x: 0, y: 400, width: 200, height: 100 },
      ],
      hiddenNodeIds: ["a"],
    });
    expect(note("n1")).toBeNull();
    expect(body("n2")!.getAttribute("aria-label")).toBeNull();
    expect(body("n2").textContent).toBe("Empty note");
    expect(body("n2")!.getAttribute("aria-roledescription")).toBe("note");
  });
});

function pointer() {
  return { button: 0, pointerId: 1, pointerType: "mouse", isPrimary: true };
}
