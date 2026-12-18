import {
  GraphCanvas,
  GraphWorkbench,
  createGraphEditorRuntime,
  getGraphEditorGroupCollapseProjection,
  getGraphEditorNodeSize,
  type GraphCanvasEdge,
  type GraphCanvasGroup,
  type GraphCanvasNodeData,
  type GraphEditorDocument,
  type GraphEditorRuntimeState,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

// Collapsed groups in GraphCanvas (#162). jsdom has no layout: geometry comes from the shared
// projection, so edge paths can be compared with its anchors exactly.

const port = (id: string) => ({ id, label: id === "in" ? "In" : "Out" });
function denseNodes(): GraphCanvasNodeData[] {
  return [
    { id: "src", label: "Source", x: 0, y: 100, outputs: [port("out")] },
    { id: "a", label: "Alpha", x: 300, y: 40, inputs: [port("in")], outputs: [port("out")] },
    { id: "b", label: "Beta", x: 300, y: 240, inputs: [port("in")], outputs: [port("out")] },
    { id: "sink", label: "Sink", x: 700, y: 100, inputs: [port("in")] },
  ];
}
const edge = (id: string, source: string, target: string): GraphCanvasEdge => ({
  id,
  sourceNodeId: source,
  sourcePortId: "out",
  targetNodeId: target,
  targetPortId: "in",
});
function denseEdges(): GraphCanvasEdge[] {
  return [
    edge("src-a", "src", "a"),
    edge("a-b", "a", "b"),
    edge("b-sink", "b", "sink"),
    edge("a-sink", "a", "sink"),
  ];
}

const frame = (groupId: string) =>
  document.querySelector<HTMLElement>(
    `[data-slot='workflow-builder-group'][data-group-id='${groupId}']`,
  );
const toggle = (groupId: string) =>
  document.querySelector<HTMLButtonElement>(
    `[data-slot='workflow-builder-group-toggle'][data-group-id='${groupId}']`,
  );
const nodeElement = (nodeId: string) =>
  document.querySelector(`[data-slot='workflow-builder-node'][data-node-id='${nodeId}']`);
const edgeHit = (edgeId: string) =>
  document.querySelector<SVGPathElement>(
    `[data-slot='workflow-builder-edge-hit'][data-edge-id='${edgeId}']`,
  );
const pathStart = (path: string) =>
  path
    .match(/^M ([-\d.]+) ([-\d.]+)/)!
    .slice(1)
    .map(Number);
const pathEnd = (path: string) =>
  path
    .match(/([-\d.]+) ([-\d.]+)$/)!
    .slice(1)
    .map(Number);

function Harness({
  initialCollapsed = false,
  readOnly,
  onToggle,
  onNodes,
  initialSelection,
}: {
  initialCollapsed?: boolean;
  readOnly?: boolean;
  onToggle?: (groupId: string, collapsed: boolean) => void;
  onNodes?: (nodes: GraphCanvasNodeData[]) => void;
  initialSelection?: GraphEditorSelectionState;
}) {
  const [nodes, setNodes] = React.useState(denseNodes);
  const [groups, setGroups] = React.useState<GraphCanvasGroup[]>([
    { id: "g", label: "Core", nodeIds: ["a", "b"], minimized: initialCollapsed },
  ]);
  const [selection, setSelection] = React.useState<GraphEditorSelectionState>(
    initialSelection ?? { nodeIds: [], edgeIds: [] },
  );
  return (
    <GraphCanvas
      nodes={nodes}
      edges={denseEdges()}
      groups={groups}
      readOnly={readOnly}
      semanticZoom={false}
      selectedNodeIds={selection.nodeIds}
      selectedEdgeIds={selection.edgeIds}
      selectedGroupIds={selection.groupIds ?? []}
      onSelectionStateChange={setSelection}
      onNodesChange={(next) => {
        onNodes?.(next);
        setNodes(next);
      }}
      onGroupCollapsedChange={(groupId, collapsed) => {
        onToggle?.(groupId, collapsed);
        setGroups((current) =>
          current.map((group) =>
            group.id === groupId ? { ...group, minimized: collapsed } : group,
          ),
        );
      }}
    />
  );
}

afterEach(() => cleanup());

// A browser marks every mouse pointer primary; jsdom defaults to false.
const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true };

describe("GraphCanvas collapsed groups", () => {
  test("collapsing hides members and internal edges and routes crossing edges to the card", () => {
    const onToggle = vi.fn();
    render(<Harness onToggle={onToggle} />);
    expect(nodeElement("a")).not.toBeNull();
    expect(edgeHit("a-b")).not.toBeNull();
    const expandedPath = edgeHit("src-a")!.getAttribute("d")!;
    expect(toggle("g")!.getAttribute("aria-expanded")).toBe("true");
    expect(toggle("g")!.getAttribute("aria-label")).toBe("Collapse Core");

    act(() => {
      fireEvent.click(toggle("g")!);
    });
    expect(onToggle).toHaveBeenCalledWith("g", true);
    // Members are not mounted at all, and the internal edge is gone.
    expect(nodeElement("a")).toBeNull();
    expect(nodeElement("b")).toBeNull();
    expect(edgeHit("a-b")).toBeNull();
    // Every crossing edge keeps its own identity and path.
    for (const edgeId of ["src-a", "b-sink", "a-sink"]) {
      expect(edgeHit(edgeId)).not.toBeNull();
    }
    const card = frame("g")!;
    expect(card.dataset.collapsed).toBe("true");
    expect(card.getAttribute("aria-label")).toBe("Core");
    expect(card.getAttribute("aria-description")).toBe(
      "Collapsed group: 2 nodes; 1 incoming and 2 outgoing connections; 1 internal connection hidden",
    );
    expect(toggle("g")!.getAttribute("aria-expanded")).toBe("false");
    expect(toggle("g")!.getAttribute("aria-label")).toBe("Expand Core");
    expect(
      Array.from(
        document.querySelectorAll<HTMLElement>(
          "[data-slot='workflow-builder-group-summary'][data-group-id='g'] [data-slot='workflow-builder-group-port']",
        ),
      ).map((row) => [row.dataset.portDirection, row.dataset.nodeId, row.textContent]),
    ).toEqual([
      ["input", "a", "Alpha·In"],
      ["output", "a", "Alpha·Out"],
      ["output", "b", "Beta·Out"],
    ]);

    // Edge ends land exactly on the projection's anchors.
    const projection = getGraphEditorGroupCollapseProjection(
      {
        nodes: denseNodes(),
        edges: denseEdges(),
        groups: [{ id: "g", label: "Core", nodeIds: ["a", "b"], minimized: true }],
      },
      {
        getNodeBounds: (node) => {
          const found = denseNodes().find((candidate) => candidate.id === node.id)!;
          return {
            x: found.x,
            y: found.y,
            ...getGraphEditorNodeSize(found, { showPortColumnHeaders: true }),
          };
        },
      },
    );
    const anchor = (id: string) => {
      const point = projection.ports.find((candidate) => candidate.id === id)!.point;
      return [point.x, point.y];
    };
    expect(pathEnd(edgeHit("src-a")!.getAttribute("d")!)).toEqual(anchor("input:a:in"));
    expect(pathStart(edgeHit("b-sink")!.getAttribute("d")!)).toEqual(anchor("output:b:out"));
    expect(card.style.left).toBe(`${projection.groups[0]!.bounds.x}px`);
    expect(card.style.height).toBe(`${projection.groups[0]!.bounds.height}px`);
    expect(edgeHit("src-a")!.getAttribute("aria-description")).toBe("Into collapsed group Core");

    // Expand restores the exact previous rendering.
    act(() => {
      fireEvent.click(toggle("g")!);
    });
    expect(nodeElement("a")).not.toBeNull();
    expect(edgeHit("a-b")).not.toBeNull();
    expect(edgeHit("src-a")!.getAttribute("d")).toBe(expandedPath);
    expect(frame("g")!.dataset.collapsed).toBeUndefined();
  });

  test("dragging a collapsed card moves every member by the same delta", async () => {
    let latest: GraphCanvasNodeData[] = denseNodes();
    render(<Harness initialCollapsed onNodes={(next) => (latest = next)} />);
    const card = frame("g")!;
    const surface = document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    await act(async () => {
      fireEvent.pointerDown(card, { ...mouse, button: 0, clientX: 300, clientY: 50 });
      fireEvent.pointerMove(surface, { ...mouse, clientX: 340, clientY: 80 });
      // Dragged positions are reported once per frame.
      await new Promise((resolve) => setTimeout(resolve, 40));
      fireEvent.pointerUp(surface, { ...mouse, clientX: 340, clientY: 80 });
    });
    const moved = (id: string) => latest.find((node) => node.id === id)!;
    expect([moved("a").x, moved("a").y]).toEqual([340, 70]);
    expect([moved("b").x, moved("b").y]).toEqual([340, 270]);
    expect([moved("src").x, moved("sink").x]).toEqual([0, 700]);
  });

  test("hidden members never take a keyboard delete or nudge", () => {
    const onNodes = vi.fn();
    render(
      <Harness
        initialCollapsed
        onNodes={onNodes}
        initialSelection={{ nodeIds: ["a"], edgeIds: ["a-b"], primary: { type: "node", id: "a" } }}
      />,
    );
    const surface = document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    act(() => {
      fireEvent.keyDown(surface, { key: "Delete" });
    });
    // A selected hidden member folds into its group: nothing is deleted.
    expect(onNodes).not.toHaveBeenCalled();
    // Shift+Arrow moves the whole collapsed group instead.
    act(() => {
      fireEvent.keyDown(surface, { key: "ArrowRight", shiftKey: true });
    });
    const moved = onNodes.mock.lastCall![0] as GraphCanvasNodeData[];
    expect(
      moved.filter((node) => node.x !== denseNodes().find((n) => n.id === node.id)!.x),
    ).toEqual([
      expect.objectContaining({ id: "a", x: 310 }),
      expect.objectContaining({ id: "b", x: 310 }),
    ]);
  });

  test("read-only canvases render the persisted state without a toggle", () => {
    render(<Harness initialCollapsed readOnly />);
    expect(frame("g")!.dataset.collapsed).toBe("true");
    expect(toggle("g")).toBeNull();
    expect(nodeElement("a")).toBeNull();
  });

  test("a dependency trace runs through a collapsed group and keeps its card on the path", () => {
    const groups = [{ id: "g", label: "Core", nodeIds: ["a", "b"], minimized: true }];
    const { rerender } = render(
      <GraphCanvas
        nodes={denseNodes()}
        edges={denseEdges()}
        groups={groups}
        dependencyTrace={{ nodeIds: ["sink"], direction: "upstream" }}
      />,
    );
    expect(frame("g")!.dataset.dependencyTrace).toBe("path");
    // Every crossing edge on the path through the hidden members stays drawn and traced.
    for (const edgeId of ["src-a", "b-sink", "a-sink"]) {
      expect(
        document.querySelector(`[data-slot='workflow-builder-edge'][data-edge-id='${edgeId}']`) ??
          edgeHit(edgeId),
      ).not.toBeNull();
      expect(
        edgeHit(edgeId)!
          .closest("g")!
          .querySelector("[data-dependency-trace]")!
          .getAttribute("data-dependency-trace"),
      ).not.toBe("dimmed");
    }
    rerender(
      <GraphCanvas
        nodes={denseNodes()}
        edges={denseEdges()}
        groups={groups}
        dependencyTrace={{ nodeIds: ["src"], direction: "upstream" }}
      />,
    );
    expect(frame("g")!.dataset.dependencyTrace).toBe("dimmed");
  });

  test("the minimap draws the card instead of its members", () => {
    render(<Harness initialCollapsed />);
    const minimap = document.querySelector("[data-slot='workflow-builder-minimap']")!;
    expect(minimap.querySelectorAll("[data-slot='workflow-builder-minimap-node']")).toHaveLength(2);
    expect(
      minimap.querySelector("[data-slot='workflow-builder-minimap-group'][data-group-id='g']"),
    ).not.toBeNull();
  });
});

describe("GraphWorkbench collapsed groups", () => {
  function groupedDocument(): GraphEditorDocument {
    return {
      nodes: denseNodes(),
      edges: denseEdges(),
      groups: [{ id: "g", label: "Core", nodeIds: ["a", "b"] }],
    } as GraphEditorDocument;
  }

  function WorkbenchHarness({ runtimeRef }: { runtimeRef: { current: GraphEditorRuntimeState } }) {
    const [runtime, setRuntime] = React.useState(() =>
      createGraphEditorRuntime({ initialDocument: groupedDocument() }),
    );
    runtimeRef.current = runtime;
    return <GraphWorkbench runtime={runtime} onRuntimeChange={setRuntime} />;
  }

  test("commands, hotkeys and the frame toggle collapse and expand as single undoable steps", () => {
    const runtimeRef = { current: null as unknown as GraphEditorRuntimeState };
    render(<WorkbenchHarness runtimeRef={runtimeRef} />);
    const before = runtimeRef.current.document;
    const collapseCommand = () => screen.getByRole("button", { name: /^Collapse group/ });
    expect((collapseCommand() as HTMLButtonElement).disabled).toBe(true);

    // Selecting the group enables "Collapse group".
    const surface = document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    act(() => {
      fireEvent.pointerDown(frame("g")!, { ...mouse, button: 0 });
    });
    act(() => {
      fireEvent.pointerUp(surface, mouse);
    });
    expect(runtimeRef.current.selection.groupIds).toEqual(["g"]);
    act(() => {
      fireEvent.click(collapseCommand());
    });
    expect(runtimeRef.current.document.groups?.[0]?.minimized).toBe(true);
    expect(runtimeRef.current.document.nodes).toEqual(before.nodes);
    expect(runtimeRef.current.document.edges).toEqual(before.edges);
    expect(nodeElement("a")).toBeNull();

    // Mod+ArrowDown expands the selected collapsed group.
    const canvas = document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    act(() => {
      fireEvent.keyDown(canvas, { key: "ArrowDown", ctrlKey: true });
    });
    expect(runtimeRef.current.document.groups?.[0]?.minimized).toBeUndefined();
    expect(runtimeRef.current.document).toEqual(before);

    // The frame's own toggle collapses it again; undo restores the expanded document exactly.
    act(() => {
      fireEvent.click(toggle("g")!);
    });
    expect(runtimeRef.current.document.groups?.[0]?.minimized).toBe(true);
    const undoStack = runtimeRef.current.operationHistory.undoStack.map((entry) => entry.id);
    expect(undoStack.slice(-3)).toEqual([
      "graph.collapse-groups",
      "graph.collapse-groups",
      "graph.collapse-groups",
    ]);
    act(() => {
      fireEvent.keyDown(canvas, { key: "z", ctrlKey: true });
    });
    expect(runtimeRef.current.document).toEqual(before);
  });

  test("a selected hidden member folds into its group, so Delete removes nothing hidden", () => {
    const runtimeRef = { current: null as unknown as GraphEditorRuntimeState };
    function Controlled() {
      const [runtime, setRuntime] = React.useState(() =>
        createGraphEditorRuntime({
          initialDocument: {
            ...groupedDocument(),
            groups: [{ id: "g", label: "Core", nodeIds: ["a", "b"], minimized: true }],
          } as GraphEditorDocument,
        }),
      );
      runtimeRef.current = runtime;
      return (
        <GraphWorkbench
          runtime={runtime}
          onRuntimeChange={setRuntime}
          selectedNodeIds={["a"]}
          selectedEdgeIds={[]}
        />
      );
    }
    render(<Controlled />);
    const canvas = document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;
    expect(frame("g")!.dataset.selected).toBe("true");
    act(() => {
      fireEvent.keyDown(canvas, { key: "Delete" });
    });
    // Deleting the folded selection removes the selected group entity; every node stays.
    expect(runtimeRef.current.document.nodes.map((node) => node.id)).toEqual([
      "src",
      "a",
      "b",
      "sink",
    ]);
  });

  function collapsedRuntime(readOnly: boolean) {
    const runtimeRef = { current: null as unknown as GraphEditorRuntimeState };
    function Harness() {
      const [runtime, setRuntime] = React.useState(() =>
        createGraphEditorRuntime({
          initialDocument: {
            ...groupedDocument(),
            groups: [{ id: "g", label: "Core", nodeIds: ["a", "b"], minimized: true }],
          } as GraphEditorDocument,
        }),
      );
      runtimeRef.current = runtime;
      return <GraphWorkbench runtime={runtime} onRuntimeChange={setRuntime} readOnly={readOnly} />;
    }
    render(<Harness />);
    return runtimeRef;
  }

  function findAndChoose(query: string) {
    const canvas = document.querySelector<HTMLElement>("[data-slot='workflow-builder']")!;
    act(() => canvas.focus());
    act(() => {
      fireEvent.keyDown(canvas, { key: "f", ctrlKey: true });
    });
    const input = screen.getByRole("combobox", { name: "Find node" });
    act(() => {
      fireEvent.change(input, { target: { value: query } });
    });
    const options = screen.getAllByRole("option");
    act(() => {
      fireEvent.keyDown(input, { key: "Enter" });
    });
    return options;
  }

  test("find locates a member of a collapsed group and expands it in one undoable step", () => {
    const runtimeRef = collapsedRuntime(false);
    const options = findAndChoose("Beta");
    expect(options.map((option) => option.dataset.nodeId)).toEqual(["b"]);
    expect(options[0]!.textContent).toContain("in Core");
    expect(runtimeRef.current.document.groups?.[0]?.minimized).toBeUndefined();
    expect(runtimeRef.current.selection.nodeIds).toEqual(["b"]);
    expect(nodeElement("b")!.contains(document.activeElement)).toBe(true);
    expect(runtimeRef.current.operationHistory.undoStack.map((entry) => entry.id)).toEqual([
      "graph.collapse-groups",
    ]);
  });

  test("read-only, choosing a hidden member focuses and selects its card", () => {
    const runtimeRef = collapsedRuntime(true);
    findAndChoose("Alpha");
    expect(runtimeRef.current.document.groups?.[0]?.minimized).toBe(true);
    expect(runtimeRef.current.selection.groupIds).toEqual(["g"]);
    expect(document.activeElement).toBe(frame("g"));
  });
});
