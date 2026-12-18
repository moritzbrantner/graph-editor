import {
  GraphWorkbench,
  createGraphEditorCommands,
  graphEditorDefaultHotkeys,
  graphEditorHotkeyDefinitions,
  type GraphEditorCommandId,
  type GraphEditorDocument,
  type GraphWorkbenchController,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

afterEach(() => cleanup());

// GraphWorkbench integration of find and dependency tracing (#161).

const port = (id: string) => ({ id, label: id, type: "event" });
const document: GraphEditorDocument = {
  nodes: [
    { id: "source", label: "Source", x: 0, y: 0, outputs: [port("out")] },
    { id: "step", label: "Step", x: 400, y: 0, inputs: [port("in")], outputs: [port("out")] },
    { id: "sink", label: "Sink", x: 800, y: 0, inputs: [port("in")] },
    { id: "other", label: "Other step", x: 0, y: 400 },
  ],
  edges: [
    {
      id: "source-step",
      sourceNodeId: "source",
      sourcePortId: "out",
      targetNodeId: "step",
      targetPortId: "in",
    },
    {
      id: "step-sink",
      sourceNodeId: "step",
      sourcePortId: "out",
      targetNodeId: "sink",
      targetPortId: "in",
    },
  ],
  groups: [{ id: "g", label: "Pipeline", nodeIds: ["step"] }],
  viewport: { x: 0, y: 0, zoom: 0.5 },
};

function renderWorkbench(readOnly = false) {
  const controller: { current: GraphWorkbenchController | null } = { current: null };
  const onDocumentChange = vi.fn();
  const view = render(
    <GraphWorkbench
      document={document}
      readOnly={readOnly}
      onDocumentChange={onDocumentChange}
      renderInspector={(current) => {
        controller.current = current;
        return null;
      }}
    />,
  );
  const canvas = view.container.querySelector<HTMLElement>("[data-slot='workflow-builder']")!;
  return { ...view, controller, canvas, onDocumentChange };
}

const node = (container: HTMLElement, id: string) =>
  container.querySelector<HTMLElement>(
    `[data-slot='workflow-builder-node'][data-node-id='${id}']`,
  )!;

describe("GraphWorkbench find and trace", () => {
  test("Mod+F opens the finder; choosing a node selects it without a document edit", () => {
    const { container, controller, canvas, onDocumentChange } = renderWorkbench();
    act(() => canvas.focus());
    fireEvent.keyDown(canvas, { key: "f", ctrlKey: true });
    expect(controller.current!.view.nodeFinderOpen).toBe(true);
    const input = screen.getByRole("combobox", { name: "Find node" });
    fireEvent.change(input, { target: { value: "step" } });
    const results = screen.getAllByRole("option");
    expect(results.map((option) => option.dataset.nodeId)).toEqual(["step", "other"]);
    expect(results[0]!.textContent).toContain("in Pipeline");
    fireEvent.keyDown(input, { key: "Enter" });

    expect(controller.current!.view.nodeFinderOpen).toBe(false);
    expect(controller.current!.selection.nodeIds).toEqual(["step"]);
    expect(controller.current!.history.canUndo).toBe(false);
    // Only the viewport moved: no node, edge or group changed.
    for (const emitted of onDocumentChange.mock.calls.map(([next]) => next)) {
      expect(emitted.nodes).toBe(document.nodes);
      expect(emitted.edges).toBe(document.edges);
    }
    expect(node(container, "step").contains(globalThis.document.activeElement)).toBe(true);
  });

  test("the context pad and toolbar trace the selection; Escape clears the trace first", () => {
    const { container, controller, canvas } = renderWorkbench();
    act(() => controller.current!.actions.setSelection({ nodeIds: ["step"], edgeIds: [] }));
    const pad = container.querySelector<HTMLElement>("[data-slot='graph-workbench-context-pad']")!;
    fireEvent.click(within(pad).getByRole("button", { name: "Trace upstream" }));
    expect(controller.current!.view.dependencyTrace).toEqual({
      nodeIds: ["step"],
      direction: "upstream",
    });
    expect(node(container, "source").dataset.dependencyTrace).toBe("upstream");
    expect(node(container, "sink").dataset.dependencyTrace).toBe("dimmed");

    const toolbar = screen.getByRole("toolbar", { name: "Workbench commands" });
    const downstream = within(toolbar).getByRole("button", { name: "Trace downstream" });
    fireEvent.click(downstream);
    expect(node(container, "sink").dataset.dependencyTrace).toBe("downstream");
    expect(downstream.getAttribute("aria-pressed")).toBe("true");
    // The same command again toggles the trace off.
    act(() => void controller.current!.actions.runCommand("trace-downstream"));
    expect(controller.current!.view.dependencyTrace).toBeNull();

    act(() => controller.current!.actions.traceSelection("upstream"));
    fireEvent.keyDown(canvas, { key: "Escape" });
    expect(controller.current!.view.dependencyTrace).toBeNull();
    expect(controller.current!.selection.nodeIds).toEqual(["step"]);
    fireEvent.keyDown(canvas, { key: "Escape" });
    expect(controller.current!.selection.nodeIds).toEqual([]);
  });

  test("navigation commands stay available read-only", () => {
    const { controller } = renderWorkbench(true);
    const command = (id: string) => controller.current!.commands.find((entry) => entry.id === id)!;
    expect(command("find-node").disabled).toBe(false);
    expect(command("find-node").shortcut).toBeTruthy();
    expect(command("trace-upstream").disabled).toBe(true);
    act(() => controller.current!.actions.setSelection({ nodeIds: ["sink"], edgeIds: [] }));
    expect(command("trace-upstream").disabled).toBe(false);
    act(() => void command("trace-upstream").run());
    expect(controller.current!.view.dependencyTrace?.direction).toBe("upstream");
  });
});

describe("find and trace commands", () => {
  test("are registered with hotkeys and need a node selection to trace", () => {
    expect(graphEditorDefaultHotkeys["find-node"]).toEqual(["Mod+F"]);
    expect(graphEditorHotkeyDefinitions.map((definition) => definition.id)).toEqual(
      expect.arrayContaining(["find-node", "trace-upstream", "trace-downstream"]),
    );
    const actions = new Proxy({} as Record<GraphEditorCommandId, () => void>, {
      get: () => () => undefined,
    });
    const canRun = (nodeIds: string[]) =>
      Object.fromEntries(
        createGraphEditorCommands({
          context: {
            document,
            selection: { nodeIds, edgeIds: [] },
            viewport: document.viewport!,
            readOnly: false,
          },
          actions,
        }).map((command) => [command.id, !command.disabled]),
      );
    expect(canRun([])).toMatchObject({
      "find-node": true,
      "trace-upstream": false,
      "trace-downstream": false,
    });
    expect(canRun(["step"])).toMatchObject({ "trace-upstream": true, "trace-downstream": true });
  });
});
