import {
  GraphWorkbench,
  InspectorPanel,
  applyGraphEditorOperation,
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorRuntime,
  redoGraphEditorRuntime,
  undoGraphEditorRuntime,
  type GraphEditorDocument,
  type GraphEditorRuntimeState,
  type GraphWorkbenchInspectorSchema,
  type InspectorFieldValue,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";

// #189: the inspector re-syncs its fields whenever the selected item's authoritative data changes
// underneath it (undo, redo, an external document update), not only when the selection changes.
// A field whose authoritative value changed takes the new value; unapplied edits of other fields,
// including the focused field's draft, are kept.

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class ResizeObserver {
      disconnect() {}
      observe() {}
      unobserve() {}
    },
  );
});
afterEach(cleanup);

type WeightData = { weight?: number };

const initialDocument: GraphEditorDocument<WeightData> = {
  nodes: [
    {
      id: "a",
      label: "Alpha",
      x: 0,
      y: 0,
      data: { weight: 5 },
      outputs: [{ id: "out", label: "Out" }],
    },
    {
      id: "b",
      label: "Beta",
      x: 300,
      y: 0,
      data: { weight: 1 },
      inputs: [{ id: "in", label: "In" }],
    },
  ],
  edges: [
    {
      id: "a-b",
      sourceNodeId: "a",
      sourcePortId: "out",
      targetNodeId: "b",
      targetPortId: "in",
      status: "idle",
    },
  ],
  groups: [{ id: "g", label: "Group one", nodeIds: ["a", "b"] }],
};

const inspectorSchema: GraphWorkbenchInspectorSchema<WeightData> = {
  getNodeSections: (node) => [
    {
      id: "general",
      title: "General",
      fields: [
        { id: "label", label: "Label", type: "text", value: node.label },
        { id: "weight", label: "Weight", type: "number", value: node.data?.weight },
      ],
    },
  ],
  applyNodeValues: (node, values) => ({
    label: String(values.label ?? ""),
    data: { ...node.data, weight: typeof values.weight === "number" ? values.weight : undefined },
  }),
};

type RuntimeState = GraphEditorRuntimeState<WeightData>;
type RuntimeChange = (runtime: RuntimeState) => RuntimeState;

function renderWorkbench(initialSelection: RuntimeState["selection"]) {
  const runtimeRef: { current: RuntimeState | null } = { current: null };
  let setRuntime: (change: RuntimeChange) => void = () => {};

  function Harness() {
    const [runtime, setState] = React.useState(() =>
      createGraphEditorRuntime<WeightData>({ initialDocument, initialSelection }),
    );
    runtimeRef.current = runtime;
    setRuntime = setState;
    return (
      <GraphWorkbench
        runtime={runtime}
        inspectorSchema={inspectorSchema}
        onRuntimeChange={setState}
      />
    );
  }

  render(<Harness />);
  return {
    runtime: () => runtimeRef.current!,
    update: (change: RuntimeChange) => act(() => setRuntime(change)),
    undo: () => act(() => setRuntime(undoGraphEditorRuntime)),
    redo: () => act(() => setRuntime(redoGraphEditorRuntime)),
  };
}

function field(id: string) {
  return document.getElementById(`inspector-${id}`) as HTMLInputElement;
}

function edit(id: string, value: string) {
  fireEvent.change(field(id), { target: { value } });
}

function apply() {
  act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  });
}

function applyButton() {
  return screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement;
}

/** An external document change, as a collaborator or host command would make it. */
function withNode(
  runtime: RuntimeState,
  change: Partial<GraphEditorDocument<WeightData>["nodes"][number]>,
): RuntimeState {
  return applyGraphEditorOperation(
    runtime,
    createGraphEditorReplaceDocumentOperation({
      ...runtime.document,
      nodes: runtime.document.nodes.map((node) =>
        node.id === "a" ? { ...node, ...change } : node,
      ),
    }),
  );
}

describe("GraphWorkbench inspector re-syncs with the selected item (#189)", () => {
  test("Undo and Redo after Apply show the restored and reapplied values", () => {
    const { undo, redo } = renderWorkbench({ nodeIds: ["a"], edgeIds: [] });

    edit("label", "Renamed");
    fireEvent.focus(field("weight"));
    fireEvent.input(field("weight"), { target: { value: "7.5" } });
    fireEvent.blur(field("weight"));
    apply();
    expect(field("label").value).toBe("Renamed");
    expect(field("weight").value).toBe("7.5");
    expect(applyButton().disabled).toBe(true);

    undo();
    expect(field("label").value).toBe("Alpha");
    expect(field("weight").value).toBe("5");
    expect(applyButton().disabled).toBe(true);

    redo();
    expect(field("label").value).toBe("Renamed");
    expect(field("weight").value).toBe("7.5");
    expect(applyButton().disabled).toBe(true);
  });

  test("an external document change replaces the fields it changed", () => {
    const { update } = renderWorkbench({ nodeIds: ["a"], edgeIds: [] });

    update((runtime) => withNode(runtime, { label: "Remote", data: { weight: 9 } }));

    expect(field("label").value).toBe("Remote");
    expect(field("weight").value).toBe("9");
    expect(applyButton().disabled).toBe(true);
  });

  test("unapplied edits of fields the change did not touch are kept", () => {
    const { update, runtime } = renderWorkbench({ nodeIds: ["a"], edgeIds: [] });

    edit("label", "Draft label");
    update((current) => withNode(current, { data: { weight: 9 } }));

    expect(field("label").value).toBe("Draft label");
    expect(field("weight").value).toBe("9");
    expect(applyButton().disabled).toBe(false);
    apply();
    expect(runtime().document.nodes[0]).toMatchObject({
      label: "Draft label",
      data: { weight: 9 },
    });
  });

  test("the focused field's draft is kept until commit or Escape", () => {
    const { update } = renderWorkbench({ nodeIds: ["a"], edgeIds: [] });
    const weight = field("weight");

    // An incomplete numeric draft survives a change to another field...
    fireEvent.focus(weight);
    fireEvent.input(weight, { target: { value: "-" } });
    update((runtime) => withNode(runtime, { label: "Remote" }));
    expect(field("label").value).toBe("Remote");
    expect(weight.value).toBe("-");

    // ...and Escape reverts it to the current authoritative value.
    fireEvent.keyDown(weight, { key: "Escape" });
    expect(weight.value).toBe("5");

    // A focused text draft survives the same kind of change.
    const label = field("label");
    fireEvent.focus(label);
    edit("label", "Typing");
    update((runtime) => withNode(runtime, { data: { weight: 3 } }));
    expect(label.value).toBe("Typing");
    expect(weight.value).toBe("3");
  });

  test("a change to the edited field itself supersedes the stale edit", () => {
    const { update } = renderWorkbench({ nodeIds: ["a"], edgeIds: [] });

    edit("label", "Stale");
    update((runtime) => withNode(runtime, { label: "Remote" }));

    expect(field("label").value).toBe("Remote");
    expect(applyButton().disabled).toBe(true);
  });

  test("edge inspectors re-sync after Undo", () => {
    const { undo, runtime } = renderWorkbench({ nodeIds: [], edgeIds: ["a-b"] });

    edit("status", "warning");
    apply();
    expect(runtime().document.edges[0]?.status).toBe("warning");

    undo();
    expect(field("status").value).toBe("idle");
    expect(applyButton().disabled).toBe(true);
  });

  test("group inspectors re-sync after Undo", () => {
    const { undo, redo, runtime } = renderWorkbench({ nodeIds: [], edgeIds: [], groupIds: ["g"] });

    edit("label", "Renamed group");
    apply();
    expect(runtime().document.groups?.[0]?.label).toBe("Renamed group");

    undo();
    expect(field("label").value).toBe("Group one");
    redo();
    expect(field("label").value).toBe("Renamed group");
  });
});

describe("InspectorPanel re-syncs from changed field values (#189)", () => {
  function Host({ label, onApply }: { label: string; onApply?: () => void }) {
    return (
      <InspectorPanel
        fields={[
          { id: "label", label: "Label", type: "text", value: label },
          { id: "note", label: "Note", type: "text", value: "" },
        ]}
        onApply={onApply}
      />
    );
  }

  test("a new authoritative value reaches an uncontrolled panel without remounting", () => {
    const { rerender } = render(<Host label="One" />);
    const label = field("label");

    rerender(<Host label="Two" />);
    expect(field("label")).toBe(label);
    expect(label.value).toBe("Two");

    edit("note", "kept");
    rerender(<Host label="Three" />);
    expect(label.value).toBe("Three");
    expect(field("note").value).toBe("kept");
  });

  test("Reset returns to the current authoritative values", () => {
    const { rerender } = render(<Host label="One" />);

    edit("note", "draft");
    rerender(<Host label="Two" />);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(field("label").value).toBe("Two");
    expect(field("note").value).toBe("");
  });

  test("controlled values stay owned by the host", () => {
    const values: Record<string, InspectorFieldValue> = { label: "Host" };
    const { rerender } = render(
      <InspectorPanel
        fields={[{ id: "label", label: "Label", type: "text", value: "One" }]}
        values={values}
      />,
    );
    rerender(
      <InspectorPanel
        fields={[{ id: "label", label: "Label", type: "text", value: "Two" }]}
        values={values}
      />,
    );

    expect(field("label").value).toBe("Host");
  });
});
