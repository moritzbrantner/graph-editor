import {
  GraphCanvas,
  createGraphCanvasWorkCounters,
  getGraphCanvasViewportForBounds,
  isGraphCanvasBoundsInView,
  resolveGraphCanvasNodeFinder,
  type GraphCanvasDependencyTrace,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphCanvasProps,
  type GraphCanvasViewport,
  type GraphEditorSelectionState,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
  createLargeGraphEdges,
  createLargeGraphNodes,
} from "../../examples/workbench/src/large-graph-fixtures";

afterEach(() => cleanup());

// Find and focus existing nodes, and dependency path highlighting (#161).

const canvasSize = { width: 800, height: 500 };

const port = (id: string) => ({ id, label: id, type: "event" });
const nodes: GraphCanvasNodeData[] = [
  { id: "load", label: "Load", x: 0, y: 0, outputs: [port("out")] },
  {
    id: "left",
    label: "Merge",
    kind: "left",
    x: 400,
    y: -200,
    inputs: [port("in")],
    outputs: [port("out")],
  },
  {
    id: "right",
    label: "Merge",
    kind: "right",
    x: 400,
    y: 200,
    inputs: [port("in")],
    outputs: [port("out")],
  },
  {
    id: "join",
    label: "Join",
    x: 800,
    y: 0,
    inputs: [port("a"), port("b")],
    outputs: [port("out")],
  },
  { id: "far", label: "Far away report", x: 4000, y: 3000, inputs: [port("in")] },
  { id: "lonely", label: "Lonely", x: 0, y: 600 },
];
const edge = (
  id: string,
  source: string,
  target: string,
  targetPortId = "in",
): GraphCanvasEdge => ({
  id,
  sourceNodeId: source,
  sourcePortId: "out",
  targetNodeId: target,
  targetPortId,
});
const edges: GraphCanvasEdge[] = [
  edge("load-left", "load", "left"),
  edge("load-right", "load", "right"),
  edge("left-join", "left", "join", "a"),
  edge("right-join", "right", "join", "b"),
  edge("join-far", "join", "far"),
];

type HarnessProps = Partial<GraphCanvasProps> & {
  onState?: (state: {
    viewport: GraphCanvasViewport;
    selection: GraphEditorSelectionState;
  }) => void;
};

function Harness({ onState, ...props }: HarnessProps) {
  const [viewport, setViewport] = React.useState<GraphCanvasViewport>(
    props.viewport ?? { x: 0, y: 0, zoom: 1 },
  );
  const [selection, setSelection] = React.useState<GraphEditorSelectionState>({
    nodeIds: props.selectedNodeIds ? [...props.selectedNodeIds] : [],
    edgeIds: [],
  });
  onState?.({ viewport, selection });
  return (
    <GraphCanvas
      nodes={nodes}
      edges={edges}
      canvasSize={canvasSize}
      showMiniMap={false}
      {...props}
      viewport={viewport}
      onViewportChange={(next) => {
        setViewport(next);
        props.onViewportChange?.(next);
      }}
      selectedNodeIds={selection.nodeIds}
      onSelectionStateChange={(next) => {
        setSelection(next);
        props.onSelectionStateChange?.(next);
      }}
    />
  );
}

const root = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-slot='workflow-builder']")!;
const nodeElement = (container: HTMLElement, id: string) =>
  container.querySelector<HTMLElement>(
    `[data-slot='workflow-builder-node'][data-node-id='${id}']`,
  )!;
const edgePath = (container: HTMLElement, id: string) =>
  container
    .querySelector(`[data-slot='workflow-builder-edge-hit'][data-edge-id='${id}']`)!
    .parentElement!.querySelector<SVGPathElement>("[data-slot='workflow-builder-edge']")!;
const finderInput = () => screen.getByRole("combobox", { name: "Find node" });
const options = () => screen.queryAllByRole("option");

describe("node finder", () => {
  test("Ctrl+F opens a searchable list; Enter selects, centers and focuses the node", () => {
    const onNodesChange = vi.fn();
    const onEdgesChange = vi.fn();
    let state!: { viewport: GraphCanvasViewport; selection: GraphEditorSelectionState };
    const { container } = render(
      <Harness
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        viewport={{ x: 0, y: 0, zoom: 0.5 }}
        onState={(next) => (state = next)}
      />,
    );
    fireEvent.keyDown(root(container), { key: "f", ctrlKey: true });
    expect(finderInput()).toBe(document.activeElement);
    expect(screen.getByText("Type a name, type or id.")).toBeTruthy();

    fireEvent.change(finderInput(), { target: { value: "merge" } });
    expect(options().map((option) => option.textContent)).toEqual([
      "Mergeleft · left",
      "Mergeright · right",
    ]);
    expect(options()[0]!.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("2 matching nodes.")).toBeTruthy();

    fireEvent.keyDown(finderInput(), { key: "ArrowDown" });
    expect(finderInput().getAttribute("aria-activedescendant")).toBe(options()[1]!.id);
    fireEvent.keyDown(finderInput(), { key: "Enter" });

    expect(screen.queryByRole("combobox", { name: "Find node" })).toBeNull();
    expect(state.selection.nodeIds).toEqual(["right"]);
    // Shown at the focus zoom (1), centered in the canvas.
    const element = nodeElement(container, "right");
    const bounds = {
      x: 400,
      y: 200,
      width: Number.parseFloat(element.style.width),
      height: Number.parseFloat(element.style.height),
    };
    expect(state.viewport.zoom).toBe(1);
    expect(isGraphCanvasBoundsInView(bounds, state.viewport, canvasSize, 32)).toBe(true);
    expect(state.viewport.x).toBe(Math.round(400 - (400 + bounds.width / 2)));
    // Focus moved to the node, so it draws in full and the keyboard continues from it.
    expect(element.contains(document.activeElement)).toBe(true);
    expect(element.dataset.detailLevel).toBe("full");
    expect(onNodesChange).not.toHaveBeenCalled();
    expect(onEdgesChange).not.toHaveBeenCalled();
  });

  test("Escape closes without changing selection, viewport or document", () => {
    const onViewportChange = vi.fn();
    const onSelectionStateChange = vi.fn();
    const onNodesChange = vi.fn();
    const { container } = render(
      <Harness
        onViewportChange={onViewportChange}
        onSelectionStateChange={onSelectionStateChange}
        onNodesChange={onNodesChange}
      />,
    );
    const toolbarButton = screen.getByRole("button", { name: "Find node" });
    act(() => toolbarButton.focus());
    fireEvent.click(toolbarButton);
    fireEvent.change(finderInput(), { target: { value: "far" } });
    expect(options()).toHaveLength(1);
    fireEvent.keyDown(finderInput(), { key: "Escape" });
    expect(screen.queryByRole("search", { name: "Find node" })).toBeNull();
    expect(document.activeElement).toBe(toolbarButton);
    expect(onViewportChange).not.toHaveBeenCalled();
    expect(onSelectionStateChange).not.toHaveBeenCalled();
    expect(onNodesChange).not.toHaveBeenCalled();
    expect(root(container)).toBeTruthy();
  });

  test("an off-screen result is panned into view; a visible one at a close zoom is not moved", () => {
    let state!: { viewport: GraphCanvasViewport; selection: GraphEditorSelectionState };
    render(<Harness viewport={{ x: 0, y: 0, zoom: 1.5 }} onState={(next) => (state = next)} />);
    fireEvent.click(screen.getByRole("button", { name: "Find node" }));
    fireEvent.change(finderInput(), { target: { value: "far away" } });
    fireEvent.click(options()[0]!);
    // The current, closer zoom is kept and the node is centered.
    expect(state.viewport.zoom).toBe(1.5);
    expect(state.selection.nodeIds).toEqual(["far"]);
    const centered = state.viewport;

    fireEvent.click(screen.getByRole("button", { name: "Find node" }));
    fireEvent.change(finderInput(), { target: { value: "far" } });
    fireEvent.keyDown(finderInput(), { key: "Enter" });
    expect(state.viewport).toBe(centered);
  });

  test("a node larger than the canvas at the minimum zoom is centered at minZoom", () => {
    let state!: { viewport: GraphCanvasViewport };
    render(
      <Harness
        minZoom={0.6}
        canvasSize={{ width: 120, height: 80 }}
        onState={(next) => (state = next)}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Find node" }));
    fireEvent.change(finderInput(), { target: { value: "join" } });
    fireEvent.keyDown(finderInput(), { key: "Enter" });
    expect(state.viewport.zoom).toBe(0.6);
  });

  test("hidden nodes are no results, host text is searched, and nodeFinder={false} turns it off", () => {
    const { container, rerender } = render(
      <Harness
        hiddenNodeIds={["lonely"]}
        nodeFinder={{
          getNodeSearchText: (node) =>
            node.id === "join" ? { keywords: ["contains: lonely"] } : undefined,
        }}
      />,
    );
    fireEvent.keyDown(root(container), { key: "F", metaKey: true });
    fireEvent.change(finderInput(), { target: { value: "lonely" } });
    expect(options().map((option) => option.dataset.nodeId)).toEqual(["join"]);

    rerender(<Harness nodeFinder={false} />);
    expect(screen.queryByRole("button", { name: "Find node" })).toBeNull();
    expect(screen.queryByRole("search", { name: "Find node" })).toBeNull();
    fireEvent.keyDown(root(container), { key: "f", ctrlKey: true });
    expect(screen.queryByRole("search", { name: "Find node" })).toBeNull();
  });

  test("resolves options and places bounds within zoom limits", () => {
    expect(resolveGraphCanvasNodeFinder(undefined)).toEqual({
      enabled: true,
      limit: 50,
      focusZoom: 1,
    });
    expect(resolveGraphCanvasNodeFinder({ limit: -3, focusZoom: Number.NaN })).toMatchObject({
      enabled: true,
      limit: 50,
      focusZoom: 1,
    });
    expect(resolveGraphCanvasNodeFinder({ enabled: false, limit: 7.8 })).toMatchObject({
      enabled: false,
      limit: 7,
    });
    const bounds = { x: 100, y: 100, width: 200, height: 100 };
    expect(
      getGraphCanvasViewportForBounds(
        bounds,
        { width: 1000, height: 600 },
        {
          minZoom: 0.5,
          maxZoom: 1.75,
          zoom: 1,
          align: "center",
        },
      ),
    ).toEqual({ x: 300, y: 150, zoom: 1 });
    // The fit zoom caps the preferred zoom, and maxZoom caps the fit. The padding (48 screen
    // pixels on each side) comes off the area at any zoom (#206).
    expect(
      getGraphCanvasViewportForBounds(
        bounds,
        { width: 250, height: 600 },
        {
          minZoom: 0.5,
          maxZoom: 1.75,
          zoom: 1,
        },
      ).zoom,
    ).toBeCloseTo((250 - 96) / 200);
    expect(
      getGraphCanvasViewportForBounds(
        bounds,
        { width: 5000, height: 5000 },
        {
          minZoom: 0.5,
          maxZoom: 1.75,
        },
      ).zoom,
    ).toBe(1.75);
  });
});

describe("dependency trace", () => {
  test("highlights upstream paths, dims the rest, announces, and Escape clears it first", () => {
    const onDependencyTraceChange = vi.fn();
    const onSelectionStateChange = vi.fn();
    const onNodesChange = vi.fn();
    const trace: GraphCanvasDependencyTrace = { nodeIds: ["join"], direction: "upstream" };
    const { container } = render(
      <Harness
        selectedNodeIds={["join"]}
        dependencyTrace={trace}
        onDependencyTraceChange={onDependencyTraceChange}
        onSelectionStateChange={onSelectionStateChange}
        onNodesChange={onNodesChange}
      />,
    );
    const roles = Object.fromEntries(
      nodes.map((node) => [node.id, nodeElement(container, node.id).dataset.dependencyTrace]),
    );
    expect(roles).toEqual({
      load: "upstream",
      left: "upstream",
      right: "upstream",
      join: "root",
      far: "dimmed",
      lonely: "dimmed",
    });
    // Both branches into the join stay on the path; the downstream edge fades.
    expect(edgePath(container, "left-join").dataset.dependencyTrace).toBe("upstream");
    expect(edgePath(container, "right-join").dataset.dependencyTrace).toBe("upstream");
    expect(edgePath(container, "join-far").dataset.dependencyTrace).toBe("dimmed");
    expect(edgePath(container, "left-join").getAttribute("stroke-width")).toBe("4");
    // Distinct from selection: the root keeps its selection and gets a trace outline shape.
    expect(nodeElement(container, "join").dataset.selected).toBe("true");
    expect(nodeElement(container, "join").className).toContain("outline-double");
    expect(nodeElement(container, "left").className).toContain("outline-dashed");
    expect(nodeElement(container, "far").className).toContain("opacity-30");
    expect(
      container.querySelector("[data-slot='workflow-builder-dependency-trace-status']")!
        .textContent,
    ).toBe("Upstream of Join: 3 nodes, 4 connections");
    expect(
      screen.getByRole("button", { name: "Trace upstream" }).getAttribute("aria-pressed"),
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Downstream" }));
    expect(onDependencyTraceChange).toHaveBeenLastCalledWith({
      nodeIds: ["join"],
      direction: "downstream",
    });

    fireEvent.keyDown(root(container), { key: "Escape" });
    expect(onDependencyTraceChange).toHaveBeenLastCalledWith(null);
    expect(onSelectionStateChange).not.toHaveBeenCalled();
    expect(onNodesChange).not.toHaveBeenCalled();
  });

  test("uncontrolled: the toolbar traces the selection, toggles off, and the clear button resets", () => {
    const { container } = render(<Harness selectedNodeIds={["left"]} />);
    expect(nodeElement(container, "load").dataset.dependencyTrace).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Trace downstream" }));
    expect(nodeElement(container, "join").dataset.dependencyTrace).toBe("downstream");
    expect(nodeElement(container, "far").dataset.dependencyTrace).toBe("downstream");
    expect(nodeElement(container, "right").dataset.dependencyTrace).toBe("dimmed");
    expect(
      container.querySelector("[data-slot='workflow-builder-dependency-trace-status']")!
        .textContent,
    ).toBe("Downstream of Merge: 2 nodes, 2 connections");
    fireEvent.click(screen.getByRole("button", { name: "Trace downstream" }));
    expect(container.querySelector("[data-slot='workflow-builder-dependency-trace']")).toBeNull();
    expect(nodeElement(container, "right").dataset.dependencyTrace).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: "Trace upstream" }));
    fireEvent.click(screen.getByRole("button", { name: "Both" }));
    expect(nodeElement(container, "load").dataset.dependencyTrace).toBe("upstream");
    expect(nodeElement(container, "join").dataset.dependencyTrace).toBe("downstream");
    fireEvent.click(screen.getByRole("button", { name: "Clear dependency trace" }));
    expect(nodeElement(container, "load").dataset.dependencyTrace).toBeUndefined();
  });

  test("tied edges keep their trace through the tie; a tie off every path fades", () => {
    const wireTies = [{ id: "tie", edgeIds: ["left-join", "right-join"], x: 700, y: 100 }];
    const tie = (container: HTMLElement) =>
      container.querySelector<HTMLElement>("[data-slot='workflow-builder-wire-tie-frame']")!;
    const { container, rerender } = render(
      <Harness
        wireTies={wireTies}
        dependencyTrace={{ nodeIds: ["join"], direction: "upstream" }}
      />,
    );
    expect(edgePath(container, "left-join").dataset.wireTieId).toBe("tie");
    expect(edgePath(container, "left-join").dataset.dependencyTrace).toBe("upstream");
    expect(tie(container).dataset.dependencyTrace).toBeUndefined();

    rerender(
      <Harness
        wireTies={wireTies}
        dependencyTrace={{ nodeIds: ["join"], direction: "downstream" }}
      />,
    );
    expect(edgePath(container, "left-join").dataset.dependencyTrace).toBe("dimmed");
    expect(tie(container).dataset.dependencyTrace).toBe("dimmed");
  });

  test("works read-only, and the trace buttons need a selected node", () => {
    const { container } = render(<Harness readOnly />);
    expect(
      (screen.getByRole("button", { name: "Trace upstream" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    fireEvent.click(
      nodeElement(container, "far").querySelector("[data-slot='workflow-node-select']")!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Trace upstream" }));
    expect(nodeElement(container, "load").dataset.dependencyTrace).toBe("upstream");
    expect(nodeElement(container, "lonely").dataset.dependencyTrace).toBe("dimmed");
  });
});

describe("work stays bounded on large graphs", () => {
  test("a trace walks only its subgraph, and moving nodes never retraces", () => {
    const largeNodes = createLargeGraphNodes(1_000);
    const largeEdges = createLargeGraphEdges(1_000, 999);
    const counters = createGraphCanvasWorkCounters();
    const onNodesChange = vi.fn();
    const props = {
      nodes: largeNodes,
      edges: largeEdges,
      canvasSize,
      showMiniMap: false,
      workCounters: counters,
      onNodesChange,
      viewport: { x: 0, y: 0, zoom: 1 },
      dependencyTrace: { nodeIds: ["n40"], direction: "upstream" } as const,
    };
    const { rerender } = render(<GraphCanvas {...props} />);
    // The chain n0 → … → n40: 40 nodes upstream, one edge-list entry each.
    expect(counters.dependencyTraces).toBe(1);
    expect(counters.dependencyTraceVisits).toBe(40);

    const moved = [...largeNodes];
    moved[3] = { ...largeNodes[3]!, x: largeNodes[3]!.x + 10 };
    rerender(<GraphCanvas {...props} nodes={moved} />);
    expect(counters.dependencyTraces).toBe(1);

    rerender(
      <GraphCanvas
        {...props}
        nodes={moved}
        dependencyTrace={{ nodeIds: ["n40"], direction: "downstream" }}
      />,
    );
    expect(counters.dependencyTraces).toBe(2);
    expect(counters.dependencyTraceVisits).toBe(40 + 999 - 40);
  });

  test("the finder builds its entries only while open and tests each node once per query", () => {
    const largeNodes = createLargeGraphNodes(2_000);
    const counters = createGraphCanvasWorkCounters();
    const { container } = render(
      <GraphCanvas
        nodes={largeNodes}
        edges={[]}
        canvasSize={canvasSize}
        showMiniMap={false}
        workCounters={counters}
      />,
    );
    const scansBefore = counters.nodeScans;
    fireEvent.keyDown(root(container), { key: "f", ctrlKey: true });
    expect(counters.nodeScans).toBe(scansBefore + 1);
    fireEvent.change(finderInput(), { target: { value: "node 1999" } });
    expect(counters.nodeSearches).toBe(1);
    expect(counters.nodeSearchCandidates).toBe(2_000);
    expect(options()[0]!.dataset.nodeId).toBe("n1999");
  });
});
