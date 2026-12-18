import {
  GraphCanvas,
  GraphNode,
  createGraphCanvasWorkCounters,
  describeGraphNodeOverview,
  getGraphCanvasDetailLevel,
  getGraphCanvasNodeDetailLevel,
  graphCanvasSemanticZoomDefaults,
  resolveGraphCanvasSemanticZoom,
  type GraphCanvasDetailLevel,
  type GraphCanvasEdge,
  type GraphCanvasNodeData,
  type GraphCanvasProps,
  type GraphCanvasViewport,
} from "@moritzbrantner/graph-editor";
import { getGraphEditorNodeGeometry } from "@moritzbrantner/graph-editor/layout";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

afterEach(() => cleanup());

// Semantic zoom (#160): detail levels from the zoom, with stable geometry at every level.

const defaults = resolveGraphCanvasSemanticZoom(undefined);

describe("semantic zoom levels", () => {
  test("defaults, disabling and repaired options", () => {
    expect(defaults).toEqual(graphCanvasSemanticZoomDefaults);
    expect(defaults).toEqual({ enabled: true, labelsZoom: 0.6, fullZoom: 0.75, hysteresis: 0.03 });
    expect(resolveGraphCanvasSemanticZoom(true)).toEqual(defaults);
    expect(resolveGraphCanvasSemanticZoom(false).enabled).toBe(false);
    expect(resolveGraphCanvasSemanticZoom({ enabled: false }).enabled).toBe(false);
    // Invalid values fall back; labels never exceed full (equal thresholds skip `labels`).
    expect(
      resolveGraphCanvasSemanticZoom({ labelsZoom: -1, fullZoom: Number.NaN, hysteresis: -2 }),
    ).toEqual(defaults);
    expect(resolveGraphCanvasSemanticZoom({ labelsZoom: 0.9, fullZoom: 0.5 })).toMatchObject({
      labelsZoom: 0.5,
      fullZoom: 0.5,
    });
    expect(resolveGraphCanvasSemanticZoom({ fullZoom: 0.4 })).toMatchObject({
      labelsZoom: 0.4,
      fullZoom: 0.4,
    });
  });

  test("thresholds decide the level without a previous level", () => {
    const levels = [0.1, 0.5, 0.59, 0.6, 0.7, 0.749, 0.75, 1, 1.75].map((zoom) =>
      getGraphCanvasDetailLevel(zoom, defaults),
    );
    expect(levels).toEqual([
      "overview",
      "overview",
      "overview",
      "labels",
      "labels",
      "labels",
      "full",
      "full",
      "full",
    ]);
    // Off: always full. Invalid zoom keeps the previous level.
    const off = resolveGraphCanvasSemanticZoom(false);
    expect(getGraphCanvasDetailLevel(0.1, off, "overview")).toBe("full");
    expect(getGraphCanvasDetailLevel(Number.NaN, defaults, "labels")).toBe("labels");
    expect(getGraphCanvasDetailLevel(0, defaults)).toBe("full");
  });

  test("hysteresis: a zoom jittering on a threshold never oscillates", () => {
    const sweep = (zooms: number[], start: GraphCanvasDetailLevel | null = null) => {
      let level = start;
      return zooms.map((zoom) => (level = getGraphCanvasDetailLevel(zoom, defaults, level)));
    };
    // Around the full threshold (0.75): leaving full needs < 0.72, re-entering needs >= 0.78.
    expect(sweep([0.8, 0.74, 0.76, 0.73, 0.75, 0.71, 0.74, 0.77, 0.78])).toEqual([
      "full",
      "full",
      "full",
      "full",
      "full",
      "labels",
      "labels",
      "labels",
      "full",
    ]);
    // Around the labels threshold (0.6).
    expect(sweep([0.65, 0.58, 0.61, 0.56, 0.61, 0.62, 0.63])).toEqual([
      "labels",
      "labels",
      "labels",
      "overview",
      "overview",
      "overview",
      "labels",
    ]);
    // A large step crosses levels at once.
    expect(sweep([1, 0.3, 1])).toEqual(["full", "overview", "full"]);
    // Toolbar steps of 0.1 from 1 down to 0.5 and back.
    const steps = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(
      (zoom) => Math.round(zoom * 10) / 10,
    );
    expect(sweep(steps)).toEqual([
      "full",
      "full",
      "full",
      "labels",
      "labels",
      "overview",
      "overview",
      "labels",
      "full",
      "full",
      "full",
    ]);
  });

  test("per-node level: host strategy, then revealed by interaction, never lowered", () => {
    expect(getGraphCanvasNodeDetailLevel("overview", undefined, undefined)).toBe("overview");
    expect(getGraphCanvasNodeDetailLevel("overview", "full", undefined)).toBe("full");
    expect(getGraphCanvasNodeDetailLevel("full", "labels", undefined)).toBe("labels");
    expect(getGraphCanvasNodeDetailLevel("overview", undefined, "labels")).toBe("labels");
    expect(getGraphCanvasNodeDetailLevel("full", undefined, "labels")).toBe("full");
    expect(getGraphCanvasNodeDetailLevel("overview", "overview", "full")).toBe("full");
  });

  test("the overview description names ports and status", () => {
    expect(
      describeGraphNodeOverview({
        id: "n",
        label: "Node",
        status: "error",
        inputs: [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ],
        outputs: [{ id: "c", label: "C" }],
      }),
    ).toBe("Inputs: A, B. Outputs: C. Status: error");
    expect(describeGraphNodeOverview({ id: "n", label: "Node", status: "idle" })).toBe("No ports");
  });
});

// A mixed graph: a default node with a composed body and port content, a minimized node, a
// compact node, and an error node.
const nodes: GraphCanvasNodeData[] = [
  {
    id: "source",
    label: "Source",
    x: 40,
    y: 40,
    outputs: [
      { id: "out", label: "Out" },
      { id: "extra", label: "Extra" },
    ],
  },
  {
    id: "body",
    label: "Body",
    description: "Has inline settings in a body.",
    x: 440,
    y: 40,
    inputs: [{ id: "in", label: "In" }],
    outputs: [{ id: "out", label: "Out" }],
  },
  {
    id: "mini",
    label: "Mini",
    minimized: true,
    x: 440,
    y: 360,
    inputs: [{ id: "in", label: "In" }],
    outputs: [{ id: "out", label: "Out" }],
  },
  {
    id: "compact",
    label: "Compact",
    variant: "compact",
    x: 840,
    y: 40,
    inputs: [{ id: "in", label: "In" }],
  },
  {
    id: "broken",
    label: "Broken",
    status: "error",
    x: 840,
    y: 360,
    inputs: [{ id: "in", label: "In" }],
  },
];
const edges: GraphCanvasEdge[] = [
  {
    id: "e1",
    sourceNodeId: "source",
    sourcePortId: "out",
    targetNodeId: "body",
    targetPortId: "in",
  },
  {
    id: "e2",
    sourceNodeId: "source",
    sourcePortId: "extra",
    targetNodeId: "mini",
    targetPortId: "in",
  },
  {
    id: "e3",
    sourceNodeId: "body",
    sourcePortId: "out",
    targetNodeId: "compact",
    targetPortId: "in",
  },
  {
    id: "e4",
    sourceNodeId: "mini",
    sourcePortId: "out",
    targetNodeId: "broken",
    targetPortId: "in",
  },
];
const bodyHeight = 56;

function renderCanvas(zoom: number, props: Partial<GraphCanvasProps> = {}) {
  const renderNodeBody = vi.fn(({ node }: { node: GraphCanvasNodeData }) => (
    <label>
      {node.label} setting <input aria-label={`${node.label} setting`} />
    </label>
  ));
  const renderPortContent = vi.fn(() => <span data-testid="port-content">content</span>);
  const onNodesChange = vi.fn();
  const onEdgesChange = vi.fn();
  const onDetailLevelChange = vi.fn();
  const onSelectionStateChange = vi.fn();
  const counters = createGraphCanvasWorkCounters();
  const view = (viewport: GraphCanvasViewport) => (
    <GraphCanvas
      nodes={nodes}
      edges={edges}
      viewport={viewport}
      minZoom={0.1}
      showMiniMap={false}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onDetailLevelChange={onDetailLevelChange}
      onSelectionStateChange={onSelectionStateChange}
      renderNodeBody={renderNodeBody}
      getNodeBodyHeight={(node) => (node.id === "body" ? bodyHeight : 0)}
      renderPortContent={renderPortContent}
      workCounters={counters}
      {...props}
    />
  );
  const result = render(view({ x: 0, y: 0, zoom }));
  const container = result.container;
  return {
    ...result,
    counters,
    renderNodeBody,
    renderPortContent,
    onNodesChange,
    onEdgesChange,
    onDetailLevelChange,
    onSelectionStateChange,
    setZoom: (next: number) => result.rerender(view({ x: 0, y: 0, zoom: next })),
    surface: () => container.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!,
    node: (id: string) =>
      container.querySelector<HTMLElement>(
        `[data-slot='workflow-builder-node'][data-node-id='${id}']`,
      )!,
    ports: (id: string) =>
      container.querySelectorAll(
        `[data-slot='workflow-builder-node'][data-node-id='${id}'] [data-slot='workflow-node-port']`,
      ).length,
    edgePaths: () =>
      Object.fromEntries(
        [
          ...container.querySelectorAll<SVGPathElement>("[data-slot='workflow-builder-edge-hit']"),
        ].map((path) => [path.dataset.edgeId, path.getAttribute("d")]),
      ),
    nodeBoxes: () =>
      Object.fromEntries(
        [...container.querySelectorAll<HTMLElement>("[data-slot='workflow-builder-node']")].map(
          (element) => [
            element.dataset.nodeId,
            [element.style.left, element.style.top, element.style.width, element.style.height],
          ],
        ),
      ),
  };
}

describe("GraphCanvas semantic zoom", () => {
  test("each level draws less, but geometry, edges and anchors never move", () => {
    const canvas = renderCanvas(1);
    expect(canvas.surface().dataset.detailLevel).toBe("full");
    const fullBoxes = canvas.nodeBoxes();
    const fullPaths = canvas.edgePaths();
    // The rendered size is the canonical geometry.
    const bodyGeometry = getGraphEditorNodeGeometry(nodes[1]!, {
      showPortColumnHeaders: true,
      nodeBodyHeight: () => bodyHeight,
    });
    expect(fullBoxes.body).toEqual([
      "440px",
      "40px",
      `${bodyGeometry.width}px`,
      `${bodyGeometry.height}px`,
    ]);
    expect(canvas.node("body").querySelector("input")).not.toBeNull();
    expect(canvas.container.querySelector("[data-testid='port-content']")).not.toBeNull();
    expect(canvas.ports("body")).toBe(2);

    // Labels and ports: inline settings leave, their reserved space stays.
    canvas.renderNodeBody.mockClear();
    canvas.renderPortContent.mockClear();
    canvas.setZoom(0.65);
    expect(canvas.surface().dataset.detailLevel).toBe("labels");
    expect(canvas.node("body").dataset.detailLevel).toBe("labels");
    expect(canvas.renderNodeBody).not.toHaveBeenCalled();
    expect(canvas.renderPortContent).not.toHaveBeenCalled();
    expect(canvas.node("body").querySelector("input")).toBeNull();
    const placeholder = canvas
      .node("body")
      .querySelector<HTMLElement>("[data-detail-placeholder]")!;
    expect(placeholder.style.height).toBe(`${bodyHeight}px`);
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    expect(canvas.ports("body")).toBe(2);
    expect(canvas.nodeBoxes()).toEqual(fullBoxes);
    expect(canvas.edgePaths()).toEqual(fullPaths);

    // Overview: identity, status and selection only; ports are described instead of drawn.
    canvas.setZoom(0.4);
    expect(canvas.surface().dataset.detailLevel).toBe("overview");
    expect(canvas.container.querySelectorAll("[data-slot='workflow-node-port']")).toHaveLength(0);
    expect(canvas.container.querySelector("[data-slot='graph-node-body']")).toBeNull();
    expect(canvas.container.querySelector("[data-slot='graph-node-category']")).toBeNull();
    const select = canvas.node("broken").querySelector("[data-slot='workflow-node-select']")!;
    expect(select.getAttribute("aria-label")).toBe("Broken");
    expect(select.getAttribute("aria-description")).toBe("Inputs: In. Status: error");
    expect(
      canvas.node("broken").querySelector("[data-slot='graph-node-status-dot']"),
    ).not.toBeNull();
    expect(
      canvas
        .node("compact")
        .querySelector("[data-slot='workflow-node-select']")!
        .getAttribute("aria-description"),
    ).toBe("Inputs: In");
    expect(canvas.container.querySelectorAll("[data-slot='workflow-builder-edge']")).toHaveLength(
      4,
    );
    expect(canvas.nodeBoxes()).toEqual(fullBoxes);
    expect(canvas.edgePaths()).toEqual(fullPaths);

    // Back to full: everything returns where it was.
    canvas.setZoom(1);
    expect(canvas.surface().dataset.detailLevel).toBe("full");
    expect(canvas.node("body").querySelector("input")).not.toBeNull();
    expect(canvas.nodeBoxes()).toEqual(fullBoxes);
    expect(canvas.edgePaths()).toEqual(fullPaths);
    expect(canvas.onDetailLevelChange.mock.calls.map(([level]) => level)).toEqual([
      "labels",
      "overview",
      "full",
    ]);
    // Zooming never edits the document.
    expect(canvas.onNodesChange).not.toHaveBeenCalled();
    expect(canvas.onEdgesChange).not.toHaveBeenCalled();
  });

  test("manual minimize stays separate from semantic zoom", () => {
    const canvas = renderCanvas(1);
    const mini = canvas.node("mini");
    expect(
      mini.querySelector("[data-slot='workflow-node']")!.getAttribute("data-presentation"),
    ).toBe("minimized");
    const box = canvas.nodeBoxes().mini;
    canvas.setZoom(0.3);
    expect(
      canvas
        .node("mini")
        .querySelector("[data-slot='workflow-node']")!
        .getAttribute("data-presentation"),
    ).toBe("minimized");
    expect(canvas.nodeBoxes().mini).toEqual(box);
    // The minimized content and port anchors return with the detail.
    canvas.setZoom(1);
    expect(canvas.ports("mini")).toBe(2);
  });

  test("the focused node is drawn in full and keeps its focus and selection", () => {
    const canvas = renderCanvas(0.4);
    const select = canvas
      .node("body")
      .querySelector<HTMLButtonElement>("[data-slot='workflow-node-select']")!;
    act(() => select.focus());
    // Revealed in place: the same button keeps focus while its node gains its ports and body.
    expect(canvas.node("body").dataset.detailLevel).toBe("full");
    expect(document.activeElement).toBe(select);
    expect(canvas.ports("body")).toBe(2);
    expect(canvas.node("body").querySelector("input")).not.toBeNull();
    expect(canvas.node("source").dataset.detailLevel).toBe("overview");

    // Selecting by keyboard and zooming keep the selection and the focus.
    act(() => {
      fireEvent.click(select, { detail: 0 });
    });
    expect(canvas.node("body").dataset.selected).toBe("true");
    canvas.setZoom(0.3);
    canvas.setZoom(1);
    canvas.setZoom(0.4);
    expect(canvas.node("body").dataset.selected).toBe("true");
    expect(document.activeElement).toBe(select);

    // Focus inside an inline setting survives a level change too.
    const input = canvas.node("body").querySelector("input")!;
    act(() => input.focus());
    canvas.setZoom(0.2);
    expect(document.activeElement).toBe(input);

    // Leaving the node returns it to the canvas level.
    act(() => input.blur());
    expect(canvas.node("body").dataset.detailLevel).toBe("overview");
  });

  test("a level change keeps a focused select button across overview and labels", () => {
    const canvas = renderCanvas(1);
    const select = canvas
      .node("source")
      .querySelector<HTMLButtonElement>("[data-slot='workflow-node-select']")!;
    act(() => select.focus());
    canvas.setZoom(0.3);
    canvas.setZoom(0.65);
    canvas.setZoom(1);
    expect(document.activeElement).toBe(select);
  });

  test("hosts choose per-node detail; false turns semantic zoom off", () => {
    const canvas = renderCanvas(0.4, {
      getNodeDetailLevel: (node, level) => (node.id === "broken" ? "labels" : level),
    });
    expect(canvas.node("broken").dataset.detailLevel).toBe("labels");
    expect(canvas.ports("broken")).toBe(1);
    expect(canvas.node("source").dataset.detailLevel).toBe("overview");
    cleanup();

    const off = renderCanvas(0.2, { semanticZoom: false });
    expect(off.surface().dataset.detailLevel).toBe("full");
    expect(off.ports("source")).toBe(2);
    expect(off.container.querySelector("[data-slot='workflow-builder-detail-level']")).toBeNull();
  });

  test("custom thresholds and the toolbar's announced level", () => {
    const canvas = renderCanvas(0.9, { semanticZoom: { labelsZoom: 0.8, fullZoom: 1.2 } });
    expect(canvas.surface().dataset.detailLevel).toBe("labels");
    const status = canvas.container.querySelector("[data-slot='workflow-builder-detail-level']")!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("Labels and ports");
    canvas.setZoom(0.5);
    expect(status.textContent).toBe("Overview");
    canvas.setZoom(1.3);
    expect(status.textContent).toBe("Full detail");
  });

  test("work counters: overview nodes draw no ports", () => {
    const canvas = renderCanvas(1);
    const portCount = nodes.reduce(
      (sum, node) => sum + (node.inputs?.length ?? 0) + (node.outputs?.length ?? 0),
      0,
    );
    expect(canvas.counters.portsRendered).toBe(portCount * canvas.counters.nodeDetailPlans);
    const before = { ...canvas.counters };
    canvas.setZoom(0.3);
    expect(canvas.counters.nodeDetailPlans - before.nodeDetailPlans).toBeGreaterThan(0);
    expect(canvas.counters.portsRendered - before.portsRendered).toBe(0);
    // Zooming within a level plans no detail again.
    const within = { ...canvas.counters };
    canvas.setZoom(0.25);
    expect(canvas.counters.nodeDetailPlans).toBe(within.nodeDetailPlans);
  });
});

describe("GraphNode detail levels", () => {
  const node = {
    id: "n",
    label: "Standalone",
    category: "Tool",
    description: "A description",
    inputs: [{ id: "in", label: "In" }],
    outputs: [{ id: "out", label: "Out" }],
  };

  test("a standalone node honours its detail level with the same size", () => {
    const sizes = (["full", "labels", "overview"] as const).map((detailLevel) => {
      const { container } = render(
        <GraphNode
          node={node}
          detailLevel={detailLevel}
          nodeBodyHeight={() => 40}
          body={<input aria-label="setting" />}
          renderPortContent={() => <span data-testid="content" />}
        />,
      );
      const shell = container.querySelector<HTMLElement>("[data-slot='workflow-node']")!;
      const result = {
        level: shell.dataset.detailLevel,
        size: [shell.style.width, shell.style.height],
        input: container.querySelector("input") !== null,
        placeholder: container.querySelector("[data-detail-placeholder]") !== null,
        ports: container.querySelectorAll("[data-slot='workflow-node-port']").length,
        content: container.querySelector("[data-testid='content']") !== null,
        chip: container.querySelector("[data-slot='graph-node-category']") !== null,
      };
      cleanup();
      return result;
    });
    expect(sizes.map(({ size }) => size.join("x"))).toEqual(
      Array(3).fill(sizes[0]!.size.join("x")),
    );
    expect(sizes.map(({ size: _size, ...rest }) => rest)).toEqual([
      { level: "full", input: true, placeholder: false, ports: 2, content: true, chip: true },
      { level: "labels", input: false, placeholder: true, ports: 2, content: false, chip: true },
      {
        level: "overview",
        input: false,
        placeholder: false,
        ports: 0,
        content: false,
        chip: false,
      },
    ]);
  });
});
