import { type EditorCommandDefinition } from "@moenarch/editor-core/hotkeys";
import {
  GraphWorkbench,
  createGraphEditorMoveNodesOperation,
  createGraphEditorRuntime,
  createGraphEditorUpdateViewportOperation,
  undoGraphEditorRuntime,
  useGraphWorkbenchController,
  type GraphEditorDocument,
  type GraphEditorRuntimeState,
  type GraphEditorSelectionState,
  type GraphWorkbenchController,
  type GraphWorkbenchProps,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, renderHook } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { useGraphWorkbenchHotkeys } from "../react/workbench/hotkeys";

// Behavioral coverage for the workbench controller questions in #94 and read-only history (#181).

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Document = GraphEditorDocument;

const twoNodes: Document = {
  nodes: [
    { id: "a", label: "A", x: 0, y: 0 },
    { id: "b", label: "B", x: 320, y: 0 },
  ],
  edges: [],
};
const template = { id: "added", label: "Added" };

function nodeIds(document: Document) {
  return document.nodes.map((node) => node.id).join(",");
}

/**
 * Renders a `GraphWorkbench` whose host owns the `document` prop (and, optionally, the selection).
 * `accept` decides whether the host stores each emitted document; the host can also set its
 * document later through `setHostDocument`.
 */
function renderControlledDocument({
  accept,
  controlSelection = false,
  initialSelection = { nodeIds: [], edgeIds: [] },
  ...props
}: {
  accept: boolean;
  controlSelection?: boolean;
  initialSelection?: GraphEditorSelectionState;
} & Partial<GraphWorkbenchProps>) {
  const controller: { current: GraphWorkbenchController | null } = { current: null };
  const emitted: Document[] = [];
  const host: {
    setDocument: ((document: Document) => void) | null;
    rerender: (() => void) | null;
  } = { setDocument: null, rerender: null };

  function Host() {
    const [document, setDocument] = React.useState(twoNodes);
    const [selection, setSelection] = React.useState(initialSelection);
    const [, setTick] = React.useState(0);
    host.setDocument = setDocument;
    host.rerender = () => setTick((tick) => tick + 1);

    return (
      <GraphWorkbench
        {...props}
        document={document}
        nodeTemplates={[template]}
        onDocumentChange={(next) => {
          emitted.push(next);
          if (accept) {
            setDocument(next);
          }
        }}
        {...(controlSelection
          ? {
              selectedNodeIds: selection.nodeIds,
              selectedEdgeIds: selection.edgeIds,
              onSelectionStateChange: setSelection,
            }
          : {})}
        renderToolbar={(next) => {
          controller.current = next;
          return null;
        }}
        renderPalette={() => null}
        renderInspector={() => null}
        renderContextPad={() => null}
      />
    );
  }

  render(<Host />);
  return { controller: () => controller.current!, emitted, host };
}

describe("controlled document and selection sync (#94 item 1)", () => {
  test.each([
    ["uncontrolled selection", false],
    ["controlled selection", true],
  ])("a rejected edit resets to the host document (%s)", (_name, controlSelection) => {
    const { controller, emitted } = renderControlledDocument({ accept: false, controlSelection });

    act(() => controller().actions.addTemplateNode(template, { x: 0, y: 300 }));

    expect(nodeIds(emitted.at(-1)!)).toBe("a,b,added");
    expect(nodeIds(controller().document)).toBe("a,b");
  });

  test("a rejected edit that keeps the selection still resets to the host document", () => {
    const { controller, emitted } = renderControlledDocument({ accept: false });

    act(() => controller().dispatch(createGraphEditorMoveNodesOperation({ a: { x: 40, y: 0 } })));

    expect(emitted).toHaveLength(1);
    expect(controller().document.nodes.map((node) => node.x)).toEqual([0, 320]);
  });

  test("an accepted edit stays and keeps its undo history", () => {
    const { controller } = renderControlledDocument({ accept: true, controlSelection: true });

    act(() => controller().actions.addTemplateNode(template, { x: 0, y: 300 }));

    expect(nodeIds(controller().document)).toBe("a,b,added");
    expect(controller().history.canUndo).toBe(true);
  });

  test("the host can accept a previously rejected document later", () => {
    const { controller, emitted, host } = renderControlledDocument({ accept: false });

    act(() => controller().actions.addTemplateNode(template, { x: 0, y: 300 }));
    expect(nodeIds(controller().document)).toBe("a,b");

    act(() => host.setDocument!(emitted.at(-1)!));

    expect(nodeIds(controller().document)).toBe("a,b,added");
  });

  test("controlled selection is the selection edits and undo record", () => {
    const { controller } = renderControlledDocument({
      accept: true,
      controlSelection: true,
      initialSelection: { nodeIds: ["a"], edgeIds: [] },
    });

    act(() => controller().actions.setSelection({ nodeIds: ["b"], edgeIds: [] }));
    expect(controller().selection.nodeIds).toEqual(["b"]);
    expect(controller().runtime.selection.nodeIds).toEqual(["b"]);

    act(() => controller().actions.addTemplateNode(template, { x: 0, y: 300 }));
    expect(controller().selection.nodeIds).toEqual(["added"]);

    act(() => controller().actions.undo());
    expect(nodeIds(controller().document)).toBe("a,b");
    expect(controller().selection.nodeIds).toEqual(["b"]);
  });

  test("host rerenders with an unchanged document and selection do not resynchronize", () => {
    const normalizeDocument = vi.fn((document: Document) => document);
    const { host } = renderControlledDocument({
      accept: true,
      controlSelection: true,
      normalizeDocument,
    });
    const callsAfterMount = normalizeDocument.mock.calls.length;

    act(() => host.rerender!());
    act(() => host.rerender!());

    expect(normalizeDocument).toHaveBeenCalledTimes(callsAfterMount);
  });
});

describe("actions called back to back in one event compose (#208)", () => {
  const selectB: GraphEditorSelectionState = {
    nodeIds: ["b"],
    edgeIds: [],
    primary: { type: "node", id: "b" },
  };
  const viewport = { x: -120, y: 40, zoom: 1.25 };
  const viewportOperation = createGraphEditorUpdateViewportOperation(viewport, { history: false });
  const movedA = (document: Document): Document => ({
    ...document,
    nodes: document.nodes.map((node) => (node.id === "a" ? { ...node, x: 160 } : node)),
  });
  const nodeX = (document: Document, id: string) =>
    document.nodes.find((node) => node.id === id)?.x;
  /** A host that owns the document and stores every emitted one at once. */
  function renderAcceptingHost() {
    return renderHook(() => {
      const [document, setDocument] = React.useState(twoNodes);
      return useGraphWorkbenchController({ document, onDocumentChange: setDocument });
    });
  }

  test("select, then change the viewport", () => {
    const { result } = renderAcceptingHost();

    act(() => {
      result.current.actions.setSelection(selectB);
      result.current.view.setZoom(1.5);
    });

    expect(result.current.selection.nodeIds).toEqual(["b"]);
    expect(result.current.document.viewport?.zoom).toBe(1.5);

    act(() => {
      result.current.actions.setSelection({ nodeIds: ["a"], edgeIds: [] });
      result.current.dispatch(viewportOperation);
    });

    expect(result.current.selection.nodeIds).toEqual(["a"]);
    expect(result.current.document.viewport).toEqual(viewport);
  });

  test("select, then update the document, and the reverse", () => {
    const { result } = renderAcceptingHost();

    act(() => {
      const { document } = result.current;
      result.current.actions.setSelection(selectB);
      result.current.actions.updateDocument(movedA(document));
    });

    expect(result.current.selection.nodeIds).toEqual(["b"]);
    expect(nodeX(result.current.document, "a")).toBe(160);

    act(() => {
      const { document } = result.current;
      result.current.actions.updateDocument({ ...movedA(document), nodes: [...twoNodes.nodes] });
      result.current.actions.setSelection({ nodeIds: ["a"], edgeIds: [] });
    });

    expect(result.current.selection.nodeIds).toEqual(["a"]);
    expect(nodeX(result.current.document, "a")).toBe(0);
    // Each step stays its own undo entry, in call order.
    act(() => result.current.actions.undo());
    expect(nodeX(result.current.document, "a")).toBe(160);
  });

  test("a later action starts from the earlier one: add a node, then group the selection", () => {
    const { result } = renderAcceptingHost();

    act(() => {
      result.current.actions.addTemplateNode(template, { x: 0, y: 300 });
      result.current.actions.groupSelection();
    });

    expect(nodeIds(result.current.document)).toBe("a,b,added");
    expect(result.current.document.groups?.[0]?.nodeIds).toEqual(["added"]);
  });

  test("a controlled document and selection host receives both changes", () => {
    const { controller, emitted } = renderControlledDocument({
      accept: true,
      controlSelection: true,
    });

    act(() => {
      controller().actions.setSelection(selectB);
      controller().dispatch(viewportOperation);
    });

    expect(controller().selection.nodeIds).toEqual(["b"]);
    expect(controller().document.viewport).toEqual(viewport);
    expect(emitted.at(-1)?.viewport).toEqual(viewport);
  });

  test("a controlled runtime host that applies changes in a microtask keeps both", async () => {
    const controller: { current: GraphWorkbenchController | null } = { current: null };

    function Host() {
      const [runtime, setRuntime] = React.useState(() =>
        createGraphEditorRuntime({ initialDocument: twoNodes }),
      );
      controller.current = useGraphWorkbenchController({
        runtime,
        onRuntimeChange: (next) => queueMicrotask(() => setRuntime(next)),
      });
      return null;
    }
    render(<Host />);

    await act(async () => {
      controller.current!.actions.setSelection(selectB);
      controller.current!.dispatch(viewportOperation);
    });

    expect(controller.current!.selection.nodeIds).toEqual(["b"]);
    expect(controller.current!.document.viewport).toEqual(viewport);
  });

  test("a change the host rejects is not built upon by the next event", async () => {
    const runtime = createGraphEditorRuntime({ initialDocument: twoNodes });
    const onRuntimeChange = vi.fn<(next: GraphEditorRuntimeState) => void>();
    const { result } = renderHook(() => useGraphWorkbenchController({ runtime, onRuntimeChange }));

    act(() => result.current.actions.addTemplateNode(template, { x: 0, y: 300 }));
    expect(nodeIds(onRuntimeChange.mock.lastCall![0].document)).toBe("a,b,added");
    // The event ends: its pending changes are dropped.
    await act(async () => {});

    act(() => result.current.actions.setSelection(selectB));
    const latest = onRuntimeChange.mock.lastCall![0];
    expect(nodeIds(latest.document)).toBe("a,b");
    expect(latest.selection.nodeIds).toEqual(["b"]);
  });

  test("a rejected controlled document still resets after composed actions", () => {
    const { controller, emitted } = renderControlledDocument({ accept: false });

    act(() => {
      controller().actions.addTemplateNode(template, { x: 0, y: 300 });
      controller().actions.setSelection(selectB);
    });

    expect(emitted).toHaveLength(1);
    expect(nodeIds(controller().document)).toBe("a,b");
    expect(controller().selection.nodeIds).toEqual(["b"]);
  });
});

describe("normalizeDocument dependencies (#94 item 3)", () => {
  test("a new normalizeDocument applies to the host document", () => {
    const label = (suffix: string) => (document: Document) => ({
      ...document,
      nodes: document.nodes.map((node) => ({ ...node, label: `${node.id}-${suffix}` })),
    });
    const controller: { current: GraphWorkbenchController | null } = { current: null };
    const props = {
      document: twoNodes,
      renderToolbar: (next: GraphWorkbenchController) => {
        controller.current = next;
        return null;
      },
      renderPalette: () => null,
      renderInspector: () => null,
      renderContextPad: () => null,
    };
    const { rerender } = render(<GraphWorkbench {...props} normalizeDocument={label("one")} />);
    expect(controller.current!.document.nodes[0]?.label).toBe("a-one");

    rerender(<GraphWorkbench {...props} normalizeDocument={label("two")} />);

    expect(controller.current!.document.nodes[0]?.label).toBe("a-two");
  });
});

describe("Import JSON command (#94 item 2)", () => {
  // jsdom cannot open a picker; the stub records the input the controller clicked.
  function stubFilePicker() {
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    return () => click.mock.contexts.at(-1) as HTMLInputElement | undefined;
  }

  function renderImportController(props: Partial<GraphWorkbenchProps> = {}) {
    let document: Document = twoNodes;
    const { result } = renderHook(() =>
      useGraphWorkbenchController({
        document,
        onDocumentChange: (next) => {
          document = next;
        },
        ...props,
      }),
    );
    return { result, getDocument: () => document };
  }

  test("running the command without a file opens a JSON file picker and imports the choice", async () => {
    const imported: Document = {
      nodes: [{ id: "picked", label: "Picked", x: 0, y: 0 }],
      edges: [],
    };
    const onImportDocument = vi.fn(async () => imported);
    const getPicker = stubFilePicker();
    const { result, getDocument } = renderImportController({ onImportDocument });

    let pending: void | Promise<void> = undefined;
    act(() => {
      pending = result.current.actions.runCommand("import-json");
    });

    expect(getPicker()).toBeDefined();
    expect(getPicker()!.type).toBe("file");
    expect(getPicker()!.accept).toContain(".json");

    const file = new File([JSON.stringify(imported)], "picked.json", {
      type: "application/json",
    });
    Object.defineProperty(getPicker()!, "files", { value: [file] });
    await act(async () => {
      getPicker()!.dispatchEvent(new Event("change"));
      await pending;
    });

    expect(onImportDocument).toHaveBeenCalledWith(file);
    expect(nodeIds(getDocument())).toBe("picked");
  });

  test("cancelling the picker leaves the document unchanged", async () => {
    const onImportDocument = vi.fn(async () => twoNodes);
    const getPicker = stubFilePicker();
    const { result } = renderImportController({ onImportDocument });

    let pending: void | Promise<void> = undefined;
    act(() => {
      pending = result.current.actions.importJson();
    });
    await act(async () => {
      getPicker()!.dispatchEvent(new Event("cancel"));
      await pending;
    });

    expect(onImportDocument).not.toHaveBeenCalled();
    expect(result.current.status.actionError).toBeNull();
  });

  test("a supplied file imports directly without a picker", async () => {
    const imported: Document = {
      nodes: [{ id: "direct", label: "Direct", x: 0, y: 0 }],
      edges: [],
    };
    const click = vi.spyOn(HTMLInputElement.prototype, "click");
    const { result, getDocument } = renderImportController();

    await act(async () => {
      await result.current.actions.importJson(
        new File([JSON.stringify(imported)], "direct.json", { type: "application/json" }),
      );
    });

    expect(click).not.toHaveBeenCalled();
    expect(nodeIds(getDocument())).toBe("direct");
  });

  test("a read-only workbench neither opens a picker nor imports", async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, "click");
    const { result } = renderImportController({ readOnly: true });

    await act(async () => {
      await result.current.actions.importJson();
    });

    expect(click).not.toHaveBeenCalled();
  });
});

describe("duplicate hotkey command ids (#94 item 4)", () => {
  function pressModK(target: HTMLElement) {
    fireEvent.keyDown(target, { key: "k", ctrlKey: true, metaKey: true });
  }

  function HotkeyHost({ commands }: { commands: EditorCommandDefinition<string>[] }) {
    useGraphWorkbenchHotkeys({ commands });
    return <div tabIndex={0} data-testid="host" />;
  }

  test("an earlier disabled entry does not suppress a matching enabled command", () => {
    const disabledRun = vi.fn();
    const enabledRun = vi.fn();
    const { getByTestId } = render(
      <HotkeyHost
        commands={[
          { id: "dup", label: "Disabled", disabled: true, hotkeys: ["Mod+K"], run: disabledRun },
          { id: "dup", label: "Enabled", hotkeys: ["Mod+K"], run: enabledRun },
        ]}
      />,
    );

    pressModK(getByTestId("host"));

    expect(disabledRun).not.toHaveBeenCalled();
    expect(enabledRun).toHaveBeenCalledTimes(1);
  });

  test("the first enabled matching entry runs once", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { getByTestId } = render(
      <HotkeyHost
        commands={[
          { id: "dup", label: "First", hotkeys: ["Mod+K"], run: first },
          { id: "dup", label: "Second", hotkeys: ["Mod+K"], run: second },
        ]}
      />,
    );

    pressModK(getByTestId("host"));

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });
});

describe("read-only history (#181)", () => {
  function runtimeWithHistory() {
    const runtime = createGraphEditorRuntime({ initialDocument: twoNodes });
    let edited: GraphEditorRuntimeState = runtime;
    const { result, unmount } = renderHook(() =>
      useGraphWorkbenchController({
        runtime,
        onRuntimeChange: (next) => {
          edited = next;
        },
      }),
    );
    act(() => result.current.actions.addTemplateNode(template, { x: 0, y: 300 }));
    unmount();
    return edited;
  }

  test("undo and redo are disabled and do nothing while read-only", () => {
    const withUndo = runtimeWithHistory();
    expect(withUndo.canUndo).toBe(true);
    const onRuntimeChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ runtime }: { runtime: GraphEditorRuntimeState }) =>
        useGraphWorkbenchController({ runtime, readOnly: true, onRuntimeChange }),
      { initialProps: { runtime: withUndo } },
    );

    const command = (id: string) => result.current.commands.find((entry) => entry.id === id);
    expect(command("undo")?.disabled).toBe(true);
    expect(command("redo")?.disabled).toBe(true);

    act(() => result.current.actions.undo());
    act(() => {
      void result.current.actions.runCommand("undo");
    });
    expect(onRuntimeChange).not.toHaveBeenCalled();

    const withRedo = undoGraphEditorRuntime(withUndo);
    rerender({ runtime: withRedo });
    expect(withRedo.canRedo).toBe(true);
    act(() => result.current.actions.redo());
    act(() => {
      void result.current.actions.runCommand("redo");
    });
    expect(onRuntimeChange).not.toHaveBeenCalled();
    expect(nodeIds(result.current.document)).toBe(nodeIds(withRedo.document));
  });

  test("writable undo and redo still work", () => {
    const withUndo = runtimeWithHistory();
    let latest = withUndo;
    const { result } = renderHook(() =>
      useGraphWorkbenchController({
        runtime: withUndo,
        onRuntimeChange: (next) => {
          latest = next;
        },
      }),
    );

    expect(result.current.commands.find((entry) => entry.id === "undo")?.disabled).toBe(false);
    act(() => result.current.actions.undo());
    expect(nodeIds(latest.document)).toBe("a,b");
  });
});
