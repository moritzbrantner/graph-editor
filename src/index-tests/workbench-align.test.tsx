import {
  GraphWorkbench,
  useGraphWorkbenchController,
  type GraphEditorDocument,
  type GraphWorkbenchProps,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test } from "vitest";

// GraphWorkbench align and distribute (#217).

afterEach(cleanup);

const document: GraphEditorDocument = {
  nodes: [
    { id: "a", label: "A", x: 0, y: 0, variant: "compact" },
    { id: "b", label: "B", x: 400, y: 80, variant: "compact" },
    { id: "c", label: "C", x: 900, y: 160, variant: "compact" },
  ],
  edges: [],
};

function renderController(props: Partial<GraphWorkbenchProps> = {}) {
  return renderHook(() => {
    const [current, setCurrent] = React.useState(document);
    return useGraphWorkbenchController({
      ...props,
      document: current,
      onDocumentChange: setCurrent,
    });
  });
}

const y = (doc: GraphEditorDocument) => doc.nodes.map((node) => node.y);

describe("GraphWorkbench align and distribute", () => {
  test("aligns the selection as one undoable step, composed in one event", () => {
    const { result } = renderController();
    expect(result.current.commands.find((command) => command.id === "align-top")?.disabled).toBe(
      true,
    );

    act(() => {
      result.current.actions.setSelection({ nodeIds: ["a", "b", "c"], edgeIds: [] });
      result.current.actions.alignSelection("align-top");
    });
    expect(y(result.current.document)).toEqual([0, 0, 0]);
    expect(result.current.history.undoStack.map((entry) => entry.id)).toEqual(["graph.align"]);
    expect(
      result.current.commands.find((command) => command.id === "distribute-horizontal")?.disabled,
    ).toBe(false);

    act(() => result.current.actions.undo());
    expect(y(result.current.document)).toEqual([0, 80, 160]);
  });

  test("records nothing when nothing moves", () => {
    const { result } = renderController();
    act(() => {
      result.current.actions.setSelection({ nodeIds: ["a", "b", "c"], edgeIds: [] });
      result.current.actions.alignSelection("align-top");
    });
    act(() => result.current.actions.alignSelection("align-top"));
    expect(result.current.history.undoStack).toHaveLength(1);
  });

  test("keeps the workbench's pinned nodes in place", () => {
    const { result } = renderController({ layoutOptions: { pinnedNodeIds: ["c"] } });
    act(() => {
      result.current.actions.setSelection({ nodeIds: ["a", "b", "c"], edgeIds: [] });
      result.current.actions.alignSelection("align-top");
    });
    expect(y(result.current.document)).toEqual([160, 160, 160]);
  });

  test("read-only offers nothing", () => {
    const { result } = renderController({ readOnly: true });
    act(() => {
      result.current.actions.setSelection({ nodeIds: ["a", "b", "c"], edgeIds: [] });
      result.current.actions.alignSelection("align-top");
    });
    expect(y(result.current.document)).toEqual([0, 80, 160]);
    expect(
      result.current.commands.filter(
        (command) =>
          (command.id.startsWith("align-") || command.id.startsWith("distribute-")) &&
          !command.disabled,
      ),
    ).toEqual([]);

    render(
      <GraphWorkbench
        document={document}
        readOnly
        selectedNodeIds={["a", "b", "c"]}
        selectedEdgeIds={[]}
      />,
    );
    expect(screen.queryByRole("button", { name: "Align and distribute" })).toBeNull();
  });

  test("the toolbar menu is enabled once the selection has two items", () => {
    const { rerender } = render(
      <GraphWorkbench document={document} selectedNodeIds={["a"]} selectedEdgeIds={[]} />,
    );
    const toolbarTrigger = () =>
      screen
        .getAllByRole("button", { name: "Align and distribute" })
        .find((button) => button.closest('[data-slot="graph-workbench-toolbar"]'))!;
    expect((toolbarTrigger() as HTMLButtonElement).disabled).toBe(true);
    rerender(
      <GraphWorkbench document={document} selectedNodeIds={["a", "b"]} selectedEdgeIds={[]} />,
    );
    expect((toolbarTrigger() as HTMLButtonElement).disabled).toBe(false);
  });
});
