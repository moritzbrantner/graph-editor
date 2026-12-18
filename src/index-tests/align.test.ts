import {
  alignGraphEditorItems,
  applyGraphEditorOperation,
  createGraphEditorAlignOperation,
  createGraphEditorCommands,
  createGraphEditorRuntime,
  getGraphEditorAlignItems,
  getGraphEditorGroupCollapseProjection,
  getGraphEditorNodeSize,
  graphEditorAlignModes,
  graphEditorGroupFramePadding,
  graphEditorOperationFromSerializedOperation,
  readGraphEditorOperationLog,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
  undoGraphEditorRuntime,
  type GraphEditorAlignMode,
  type GraphEditorDocument,
  type GraphEditorNode,
  type GraphEditorNodeLayoutOptions,
} from "@moritzbrantner/graph-editor";
import { describe, expect, test } from "vitest";

// Align and distribute selected nodes and groups (#217).

// Mixed sizes: a 240×48 compact node, a 230×36 minimized node and a 120-wide compact node.
const widths: Record<string, number> = { c: 120 };
const layoutOptions: GraphEditorNodeLayoutOptions = {
  nodeWidth: (node) => (node.id ? widths[node.id] : undefined),
};

function node(id: string, x: number, y: number, extra: Partial<GraphEditorNode> = {}) {
  return { id, label: id.toUpperCase(), x, y, variant: "compact", ...extra } as GraphEditorNode;
}

function mixedDocument(): GraphEditorDocument {
  return {
    nodes: [
      node("a", 0, 0),
      node("b", 400, 100, { variant: "default", minimized: true }),
      node("c", 100, 300),
    ],
    edges: [],
  };
}

function rect(document: GraphEditorDocument, id: string) {
  const found = document.nodes.find((candidate) => candidate.id === id)!;
  const size = getGraphEditorNodeSize(found, layoutOptions);
  return { x: found.x, y: found.y, ...size };
}

function positions(document: GraphEditorDocument) {
  return Object.fromEntries(document.nodes.map((entry) => [entry.id, { x: entry.x, y: entry.y }]));
}

describe("align modes", () => {
  test("measures mixed node sizes with the geometry model", () => {
    const document = mixedDocument();
    expect([rect(document, "a"), rect(document, "b"), rect(document, "c")]).toEqual([
      { x: 0, y: 0, width: 240, height: 48 },
      { x: 400, y: 100, width: 230, height: 36 },
      { x: 100, y: 300, width: 120, height: 48 },
    ]);
  });

  test.each([
    ["align-left", (r: Rect) => r.x, 0],
    ["align-center-x", (r: Rect) => r.x + r.width / 2, 315],
    ["align-right", (r: Rect) => r.x + r.width, 630],
    ["align-top", (r: Rect) => r.y, 0],
    ["align-center-y", (r: Rect) => r.y + r.height / 2, 174],
    ["align-bottom", (r: Rect) => r.y + r.height, 348],
  ] as const)("%s puts every item on the line of the combined bounds", (mode, line, value) => {
    const before = mixedDocument();
    const { document, changedNodeIds } = alignGraphEditorItems(before, mode, {
      nodeIds: ["c", "a", "b"],
      layoutOptions,
    });
    const horizontal = mode === "align-left" || mode === "align-center-x" || mode === "align-right";

    for (const id of ["a", "b", "c"]) {
      expect(line(rect(document, id))).toBe(value);
      // The other axis never moves.
      const key = horizontal ? "y" : "x";
      expect(rect(document, id)[key]).toBe(rect(before, id)[key]);
    }
    expect(changedNodeIds).toEqual(
      ["a", "b", "c"].filter((id) => line(rect(before, id)) !== value),
    );
    // Only positions change.
    expect(document.edges).toEqual(before.edges);
  });

  test("distribute-horizontal leaves equal gaps between mixed widths and keeps the span", () => {
    const before = mixedDocument();
    const { document } = alignGraphEditorItems(before, "distribute-horizontal", {
      nodeIds: ["a", "b", "c"],
      layoutOptions,
    });
    const [a, c, b] = ["a", "c", "b"].map((id) => rect(document, id)) as Rect[];
    expect(a!.x).toBe(0);
    expect(b!.x + b!.width).toBe(630);
    // Span 630, widths 240 + 120 + 230 = 590, so two 20px gaps.
    expect(c!.x - (a!.x + a!.width)).toBe(20);
    expect(b!.x - (c!.x + c!.width)).toBe(20);
    expect(document.nodes.map((entry) => entry.y)).toEqual(before.nodes.map((entry) => entry.y));
  });

  test("distribute-vertical leaves equal gaps between mixed heights", () => {
    const { document } = alignGraphEditorItems(mixedDocument(), "distribute-vertical", {
      nodeIds: ["a", "b", "c"],
      layoutOptions,
    });
    const [a, b, c] = ["a", "b", "c"].map((id) => rect(document, id)) as Rect[];
    // Span 0..348, heights 48 + 36 + 48 = 132, so two 108px gaps.
    expect(a!.y).toBe(0);
    expect(b!.y).toBe(156);
    expect(c!.y).toBe(300);
  });

  test("too few items change nothing", () => {
    const document = mixedDocument();
    expect(alignGraphEditorItems(document, "align-left", { nodeIds: ["a"] }).document).toBe(
      document,
    );
    expect(
      alignGraphEditorItems(document, "distribute-horizontal", { nodeIds: ["a", "b"] }).document,
    ).toBe(document);
    expect(alignGraphEditorItems(document, "align-top", { nodeIds: ["a", "missing"] })).toEqual({
      document,
      changedNodeIds: [],
    });
  });
});

describe("pinned nodes", () => {
  test("the first pinned item in document order is the anchor and never moves", () => {
    const before = mixedDocument();
    const { document, changedNodeIds } = alignGraphEditorItems(before, "align-left", {
      nodeIds: ["a", "b", "c"],
      pinnedNodeIds: ["c", "b"],
      layoutOptions,
    });
    // b comes before c in the document, so b anchors; c is pinned too and stays.
    expect(positions(document)).toEqual({
      a: { x: 400, y: 0 },
      b: { x: 400, y: 100 },
      c: { x: 100, y: 300 },
    });
    expect(changedNodeIds).toEqual(["a"]);
  });

  test("a pinned item splits a distribution into evenly spaced runs", () => {
    const document: GraphEditorDocument = {
      nodes: [
        node("n1", 0, 0),
        node("n2", 250, 0),
        node("n3", 700, 0),
        node("n4", 1200, 0),
        node("n5", 1500, 0),
      ],
      edges: [],
    };
    const nodeIds = document.nodes.map((entry) => entry.id);
    const result = alignGraphEditorItems(document, "distribute-horizontal", {
      nodeIds,
      pinnedNodeIds: ["n3"],
    });
    const x = result.document.nodes.map((entry) => entry.x);
    // n1 | n2 | n3 (pinned): gaps of (700 - 240 - 240) / 2 = 110.
    // n3 | n4 | n5: gaps of (1500 - 940 - 240) / 2 = 160.
    expect(x).toEqual([0, 350, 700, 1100, 1500]);
    // Without the pin, one run spans everything.
    const unpinned = alignGraphEditorItems(document, "distribute-horizontal", { nodeIds });
    expect(unpinned.document.nodes.map((entry) => entry.x)).toEqual([0, 375, 750, 1125, 1500]);
  });

  test("an item is pinned when any of its group members is", () => {
    const document = groupDocument();
    const { document: next } = alignGraphEditorItems(document, "align-top", {
      nodeIds: ["solo"],
      groupIds: ["g"],
      pinnedNodeIds: ["m2"],
    });
    // The group's frame anchors: solo moves to the frame's top edge.
    expect(positions(next).solo).toEqual({ x: 0, y: 200 - graphEditorGroupFramePadding });
    expect(positions(next).m1).toEqual(positions(document).m1);
  });
});

function groupDocument(minimized?: boolean): GraphEditorDocument {
  return {
    nodes: [node("solo", 0, 0), node("m1", 300, 200), node("m2", 360, 300), node("other", 0, 600)],
    edges: [
      {
        id: "e1",
        sourceNodeId: "m1",
        sourcePortId: "out",
        targetNodeId: "m2",
        targetPortId: "in",
      },
    ],
    groups: [{ id: "g", label: "G", nodeIds: ["m1", "m2"], ...(minimized ? { minimized } : {}) }],
  };
}

describe("groups", () => {
  test("a selected group moves as one item measured by its frame", () => {
    const before = groupDocument();
    const { document } = alignGraphEditorItems(before, "align-left", {
      // A selected member moves with its selected group, not on its own.
      nodeIds: ["solo", "m2"],
      groupIds: ["g"],
    });
    // Frame left = 300 - 24 = 276 moves to 0: both members shift by -276.
    expect(positions(document)).toMatchObject({
      solo: { x: 0, y: 0 },
      m1: { x: 24, y: 200 },
      m2: { x: 84, y: 300 },
    });
    expect(document.groups).toEqual(before.groups);
    expect(document.edges).toEqual(before.edges);
  });

  test("a collapsed group is measured by its card", () => {
    const before = groupDocument(true);
    const card = getGraphEditorGroupCollapseProjection(before, {
      getNodeBounds: (entry) => {
        const found = before.nodes.find((candidate) => candidate.id === entry.id)!;
        return { x: found.x, y: found.y, ...getGraphEditorNodeSize(found) };
      },
    }).groupById.get("g")!.bounds;
    const { document } = alignGraphEditorItems(before, "align-right", {
      nodeIds: ["solo"],
      groupIds: ["g"],
    });
    // The card (240 wide at the frame corner) is the rightmost item; solo's right edge meets it.
    expect(rect(document, "solo").x + 240).toBe(card.x + card.width);
    expect(positions(document).m1).toEqual(positions(before).m1);
    expect(document.groups).toEqual(before.groups);
  });

  test("items resolve in document order, groups claiming their members", () => {
    expect(
      getGraphEditorAlignItems(groupDocument(), {
        nodeIds: ["other", "m1", "solo", "missing"],
        groupIds: ["g", "missing"],
      }),
    ).toEqual([
      { type: "node", id: "solo", nodeIds: ["solo"] },
      { type: "group", id: "g", nodeIds: ["m1", "m2"] },
      { type: "node", id: "other", nodeIds: ["other"] },
    ]);
  });
});

describe("determinism", () => {
  test("equal leading edges distribute in document order, whatever the id order", () => {
    const document: GraphEditorDocument = {
      nodes: [node("z", 0, 0), node("y", 0, 200), node("x", 0, 400), node("w", 900, 0)],
      edges: [],
    };
    const first = alignGraphEditorItems(document, "distribute-horizontal", {
      nodeIds: ["w", "x", "y", "z"],
    });
    const second = alignGraphEditorItems(document, "distribute-horizontal", {
      nodeIds: ["z", "y", "x", "w"],
    });
    expect(first).toEqual(second);
    // z is first (fixed), then y and x in document order, w last.
    expect(first.document.nodes.map((entry) => entry.x)).toEqual([0, 300, 600, 900]);
  });

  test.each(graphEditorAlignModes)("%s is idempotent", (mode) => {
    const once = alignGraphEditorItems(mixedDocument(), mode, {
      nodeIds: ["a", "b", "c"],
      layoutOptions,
    });
    const twice = alignGraphEditorItems(once.document, mode, {
      nodeIds: ["a", "b", "c"],
      layoutOptions,
    });
    expect(twice.changedNodeIds).toEqual([]);
  });
});

describe("graph.align operation", () => {
  test("one undoable step that wire ties follow like a drag", () => {
    const before: GraphEditorDocument = {
      ...groupDocument(),
      wireTies: [{ id: "tie", edgeIds: ["e1"], x: 340, y: 260 }],
    };
    let runtime = createGraphEditorRuntime({ initialDocument: before });
    runtime = applyGraphEditorOperation(
      runtime,
      createGraphEditorAlignOperation("align-left", { nodeIds: ["solo"], groupIds: ["g"] }),
    );
    expect(runtime.document.nodes.find((entry) => entry.id === "m1")?.x).toBe(24);
    // Both endpoints moved by the same offset, so the tie moved with them.
    expect(runtime.document.wireTies).toEqual([{ id: "tie", edgeIds: ["e1"], x: 64, y: 260 }]);
    expect(runtime.operationHistory.undoStack.map((entry) => [entry.id, entry.label])).toEqual([
      ["graph.align", "Align left"],
    ]);
    runtime = undoGraphEditorRuntime(runtime);
    expect(runtime.document).toEqual(before);
  });

  test("replays from an operation log to the same document", () => {
    const options = {
      nodeIds: ["a", "b", "c"],
      pinnedNodeIds: ["b"],
      layoutOptions: { showPortColumnHeaders: false },
    };
    const operation = createGraphEditorAlignOperation("align-center-y", options);
    const payload = operation.metadata!.graphEditor!.align!;
    expect(payload).toEqual({ mode: "align-center-y", ...options });

    const log = serializeGraphEditorOperationLog(
      [serializeGraphEditorOperation("graph.align", { type: "graph.align", ...payload })],
      { exportedAt: false },
    );
    const replayed = readGraphEditorOperationLog(JSON.parse(JSON.stringify(log))).reduce(
      (runtime, entry) =>
        applyGraphEditorOperation(runtime, graphEditorOperationFromSerializedOperation(entry)),
      createGraphEditorRuntime({ initialDocument: mixedDocument() }),
    );
    const direct = applyGraphEditorOperation(
      createGraphEditorRuntime({ initialDocument: mixedDocument() }),
      operation,
    );
    expect(replayed.document).toEqual(direct.document);
    expect(replayed.document.nodes.find((entry) => entry.id === "b")).toMatchObject({
      x: 400,
      y: 100,
    });
  });

  test("operation logs reject unknown modes and malformed ids", () => {
    const read = (payload: Record<string, unknown>) =>
      readGraphEditorOperationLog({
        format: "@moritzbrantner/graph-editor/operations",
        schemaVersion: 1,
        operations: [
          {
            id: "align",
            type: "graph.align",
            schemaVersion: 1,
            payload: { type: "graph.align", ...payload },
          },
        ],
      });
    expect(() => read({ mode: "align-diagonal", nodeIds: [] })).toThrow(/Align mode/);
    expect(() => read({ mode: "align-left", nodeIds: [1] })).toThrow(/Align node ids/);
    expect(() => read({ mode: "align-left", nodeIds: ["a"], pinnedNodeIds: "a" })).toThrow(
      /pinnedNodeIds/,
    );
    expect(read({ mode: "distribute-vertical", nodeIds: ["a"], groupIds: ["g"] })).toHaveLength(1);
  });
});

describe("align commands", () => {
  const actions = Object.fromEntries(
    [
      "undo",
      "redo",
      "copy",
      "paste",
      "duplicate",
      "delete",
      "select-all",
      "fit-view",
      "auto-layout",
      "export-json",
      "import-json",
      "group-selection",
      "ungroup-selection",
      "tie-edges",
      "untie-edges",
      "find-node",
      "trace-upstream",
      "trace-downstream",
      "collapse-groups",
      "expand-groups",
      ...graphEditorAlignModes,
    ].map((id) => [id, () => {}]),
  ) as Parameters<typeof createGraphEditorCommands>[0]["actions"];

  function enabled(
    selection: { nodeIds: string[]; groupIds?: string[] },
    readOnly = false,
  ): GraphEditorAlignMode[] {
    return createGraphEditorCommands({
      actions,
      context: {
        document: groupDocument(),
        selection: { edgeIds: [], ...selection },
        readOnly,
      },
    }).flatMap((command) =>
      (graphEditorAlignModes as readonly string[]).includes(command.id) && !command.disabled
        ? [command.id as GraphEditorAlignMode]
        : [],
    );
  }

  test("need two items to align and three to distribute; a group is one item", () => {
    const aligns = graphEditorAlignModes.filter((mode) => mode.startsWith("align-"));
    expect(enabled({ nodeIds: ["solo"] })).toEqual([]);
    expect(enabled({ nodeIds: ["m1", "m2"], groupIds: ["g"] })).toEqual([]);
    expect(enabled({ nodeIds: ["solo"], groupIds: ["g"] })).toEqual(aligns);
    expect(enabled({ nodeIds: ["solo", "other"], groupIds: ["g"] })).toEqual([
      ...graphEditorAlignModes,
    ]);
  });

  test("read-only canvases offer none", () => {
    expect(enabled({ nodeIds: ["solo", "other"], groupIds: ["g"] }, true)).toEqual([]);
  });
});

type Rect = { x: number; y: number; width: number; height: number };
