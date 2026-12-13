import {
  applyGraphEditorOperation,
  applyGraphEditorWireTieChange,
  changeGraphEditorWireTies,
  createGraphEditorLayoutOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorRuntime,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorWireTieOperation,
  createGraphEditorWireTieId,
  followGraphEditorWireTiesToNodes,
  getGraphCanvasRoutedEdgeCurveBounds,
  getGraphCanvasWireTieRoutes,
  getGraphEditorWireTieByEdgeId,
  graphCanvasWireTieSlotSpacing,
  graphEditorOperationFromSerializedOperation,
  isGraphCanvasWireTieKeyboardEvent,
  moveGraphEditorGroup,
  normalizeGraphEditorDocument,
  normalizeGraphEditorWireTies,
  parseGraphEditorDocumentJson,
  planGraphCanvasWireTieFromEndpoints,
  planGraphCanvasWireTieFromStroke,
  getGraphCanvasEdgeCubics,
  planGraphEditorWireTieForEdges,
  readGraphEditorOperationLog,
  redoGraphEditorRuntime,
  removeGraphEditorEdge,
  removeGraphEditorNode,
  removeGraphEditorSelection,
  serializeGraphEditorDocument,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
  undoGraphEditorRuntime,
  validateGraphEditorDocument,
  type GraphEditorDocument,
  type GraphEditorWireTie,
  type GraphEditorWireTieChange,
} from "@moritzbrantner/graph-editor";
import { describe, expect, test } from "vitest";

/** Four sources and four targets whose four edges all cross (#83). */
function crossingDocument(wireTies?: GraphEditorWireTie[]): GraphEditorDocument {
  const sources = ["a", "b", "c", "d"];
  const targets = ["w", "x", "y", "z"];
  return {
    nodes: [
      ...sources.map((id, index) => ({
        id,
        label: id.toUpperCase(),
        x: 0,
        y: index * 160,
        outputs: [{ id: "out", label: "Out" }],
      })),
      ...targets.map((id, index) => ({
        id,
        label: id.toUpperCase(),
        x: 700,
        y: index * 160,
        inputs: [{ id: "in", label: "In" }],
      })),
    ],
    edges: [
      { id: "a-z", sourceNodeId: "a", sourcePortId: "out", targetNodeId: "z", targetPortId: "in" },
      { id: "b-y", sourceNodeId: "b", sourcePortId: "out", targetNodeId: "y", targetPortId: "in" },
      { id: "c-x", sourceNodeId: "c", sourcePortId: "out", targetNodeId: "x", targetPortId: "in" },
      { id: "d-w", sourceNodeId: "d", sourcePortId: "out", targetNodeId: "w", targetPortId: "in" },
    ],
    ...(wireTies ? { wireTies } : {}),
  };
}

const tie = (id: string, edgeIds: string[], x = 400, y = 240): GraphEditorWireTie => ({
  id,
  edgeIds,
  x,
  y,
});

/** Semantic connectivity: what a tie must never change. */
const connectivity = (document: GraphEditorDocument) =>
  document.edges.map(
    (edge) =>
      `${edge.id}:${edge.sourceNodeId}.${edge.sourcePortId}->${edge.targetNodeId}.${edge.targetPortId}`,
  );

describe("wire tie documents", () => {
  test("normalization keeps ties deterministic and never dangling", () => {
    const edgeIds = new Set(["a-z", "b-y", "c-x"]);
    expect(
      normalizeGraphEditorWireTies(
        [
          { id: " t1 ", edgeIds: [" a-z", "missing", "a-z", "b-y"], x: 10, y: 20 },
          { id: "t1", edgeIds: ["c-x"], x: 0, y: 0 },
          { id: "t2", edgeIds: ["b-y", "c-x"], x: 1, y: 2 },
          { id: "t3", edgeIds: ["missing"], x: 0, y: 0 },
          { id: "t4", edgeIds: ["c-x"], x: Number.NaN, y: 0 },
          "not a tie",
        ],
        edgeIds,
      ),
    ).toEqual([tie("t1", ["a-z", "b-y"], 10, 20), tie("t2", ["c-x"], 1, 2)]);

    const repaired = normalizeGraphEditorDocument(
      crossingDocument([tie("t1", ["a-z", "gone"]), tie("empty", ["gone"])]),
      { mode: "repair" },
    );
    expect(repaired.wireTies).toEqual([tie("t1", ["a-z"])]);
    // A document without ties carries no wireTies key at all.
    expect("wireTies" in normalizeGraphEditorDocument(crossingDocument([]))).toBe(false);
  });

  test("validation reports malformed, duplicate and dangling ties", () => {
    const diagnostics = validateGraphEditorDocument({
      ...crossingDocument(),
      wireTies: [
        tie("t1", ["a-z", "missing"]),
        tie("t1", ["a-z"]),
        { id: "t2", edgeIds: [], x: "0", y: 0 },
      ],
    });
    expect(diagnostics.map((diagnostic) => [diagnostic.code, diagnostic.path])).toEqual([
      ["missing-wire-tie-edge", "$.wireTies[0].edgeIds[1]"],
      ["duplicate-wire-tie-id", "$.wireTies[1].id"],
      ["duplicate-wire-tie-edge", "$.wireTies[1].edgeIds[0]"],
      ["invalid-wire-tie", "$.wireTies[2].x"],
      ["invalid-wire-tie", "$.wireTies[2].edgeIds"],
    ]);
    expect(validateGraphEditorDocument(crossingDocument([tie("t1", ["a-z", "b-y"])]))).toEqual([]);
    expect(
      validateGraphEditorDocument({ ...crossingDocument(), wireTies: {} }).map(
        (diagnostic) => diagnostic.code,
      ),
    ).toEqual(["invalid-wire-tie"]);
  });

  test("changes create, extend, move, remove and untie without touching edges", () => {
    const edgeIds = new Set(crossingDocument().edges.map((edge) => edge.id));
    const created = applyGraphEditorWireTieChange(
      [],
      { type: "create", tie: tie("t1", ["a-z", "b-y", "c-x"]) },
      edgeIds,
    );
    expect(created).toEqual([tie("t1", ["a-z", "b-y", "c-x"])]);

    // A new tie takes its members out of any other tie; a colliding id becomes unique.
    const second = applyGraphEditorWireTieChange(
      created,
      { type: "create", tie: tie("t1", ["c-x", "d-w"], 500, 100) },
      edgeIds,
    );
    expect(second).toEqual([tie("t1", ["a-z", "b-y"]), tie("t1-2", ["c-x", "d-w"], 500, 100)]);

    const extended = applyGraphEditorWireTieChange(
      second,
      { type: "extend", tieId: "t1", edgeIds: ["c-x", "a-z"] },
      edgeIds,
    );
    expect(extended).toEqual([tie("t1", ["a-z", "b-y", "c-x"]), tie("t1-2", ["d-w"], 500, 100)]);

    const moved = applyGraphEditorWireTieChange(extended, {
      type: "move",
      tieId: "t1",
      x: 420,
      y: 260,
    });
    expect(moved[0]).toEqual(tie("t1", ["a-z", "b-y", "c-x"], 420, 260));
    // Moving to the same place is no change at all.
    expect(
      applyGraphEditorWireTieChange(moved, { type: "move", tieId: "t1", x: 420, y: 260 }),
    ).toBe(moved);

    const untied = applyGraphEditorWireTieChange(moved, { type: "untie", edgeIds: ["b-y", "d-w"] });
    expect(untied).toEqual([tie("t1", ["a-z", "c-x"], 420, 260)]);
    expect(applyGraphEditorWireTieChange(untied, { type: "remove", tieIds: ["t1"] })).toEqual([]);
    // Members that are not existing edges never enter a tie.
    expect(
      applyGraphEditorWireTieChange(
        [],
        { type: "create", tie: tie("t9", ["ghost", "a-z"]) },
        edgeIds,
      ),
    ).toEqual([tie("t9", ["a-z"])]);
  });

  test("the tie command extends the one tie already holding selected edges", () => {
    const ties = [tie("wire-tie", ["a-z", "b-y"])];
    expect(planGraphEditorWireTieForEdges(ties, ["b-y", "c-x"], { x: 1, y: 2 })).toEqual({
      type: "extend",
      tieId: "wire-tie",
      edgeIds: ["c-x"],
    });
    expect(planGraphEditorWireTieForEdges(ties, ["a-z", "b-y"], { x: 1, y: 2 })).toBeNull();
    expect(planGraphEditorWireTieForEdges(ties, ["c-x", "d-w"], { x: 1, y: 2 })).toEqual({
      type: "create",
      tie: tie("wire-tie-2", ["c-x", "d-w"], 1, 2),
    });
    expect(createGraphEditorWireTieId(undefined)).toBe("wire-tie");
    expect([...getGraphEditorWireTieByEdgeId(ties).keys()]).toEqual(["a-z", "b-y"]);
  });

  test("removing edges or nodes updates membership and never fabricates edges", () => {
    const document = normalizeGraphEditorDocument(
      crossingDocument([tie("t1", ["a-z", "b-y", "c-x"])]),
    );

    const withoutEdge = removeGraphEditorEdge(document, "b-y");
    expect(withoutEdge.wireTies).toEqual([tie("t1", ["a-z", "c-x"])]);
    expect(withoutEdge.edges.map((edge) => edge.id)).toEqual(["a-z", "c-x", "d-w"]);

    const withoutNode = removeGraphEditorNode(document, "a");
    expect(withoutNode.wireTies).toEqual([tie("t1", ["b-y", "c-x"])]);

    const withoutSelection = removeGraphEditorSelection(document, {
      nodeIds: [],
      edgeIds: ["a-z", "b-y", "c-x"],
    });
    expect(withoutSelection.wireTies).toBeUndefined();
    expect(withoutSelection.edges.map((edge) => edge.id)).toEqual(["d-w"]);

    // Rewiring keeps the edge id, so it stays in its tie with its new endpoint.
    const runtime = applyGraphEditorOperation(
      createGraphEditorRuntime({ initialDocument: document }),
      createGraphEditorUpdateEdgeOperation("a-z", { targetNodeId: "y", targetPortId: "in" }),
    );
    expect(runtime.document.wireTies).toEqual(document.wireTies);
    expect(runtime.document.edges.find((edge) => edge.id === "a-z")?.targetNodeId).toBe("y");
  });

  test("ties follow rigid bundle moves and keep their place otherwise", () => {
    const document = crossingDocument([tie("t1", ["a-z"]), tie("t2", ["b-y"])]);
    const moved = document.nodes.map((node) =>
      node.id === "a" || node.id === "z" ? { ...node, x: node.x + 30, y: node.y - 10 } : node,
    );
    expect(
      followGraphEditorWireTiesToNodes(document.wireTies, document.edges, document.nodes, moved),
    ).toEqual([tie("t1", ["a-z"], 430, 230), tie("t2", ["b-y"])]);

    // One endpoint moving leaves the tie where it is in graph coordinates.
    const oneEndpoint = document.nodes.map((node) =>
      node.id === "a" ? { ...node, x: node.x + 30 } : node,
    );
    expect(
      followGraphEditorWireTiesToNodes(
        document.wireTies,
        document.edges,
        document.nodes,
        oneEndpoint,
      ),
    ).toBe(document.wireTies);
    // Layout moves a tie by its endpoints' mean offset.
    expect(
      followGraphEditorWireTiesToNodes(
        document.wireTies,
        document.edges,
        document.nodes,
        oneEndpoint,
        "average",
      ),
    ).toEqual([tie("t1", ["a-z"], 415, 240), tie("t2", ["b-y"])]);

    const grouped = moveGraphEditorGroup(
      { ...document, groups: [{ id: "g", label: "G", nodeIds: ["b", "y"] }] },
      "g",
      { x: 5, y: 7 },
    );
    expect(grouped.wireTies).toEqual([tie("t1", ["a-z"]), tie("t2", ["b-y"], 405, 247)]);

    const laidOut = applyGraphEditorOperation(
      createGraphEditorRuntime({ initialDocument: document }),
      createGraphEditorLayoutOperation({ direction: "right" }),
    ).document;
    expect(laidOut.wireTies?.map((candidate) => candidate.edgeIds)).toEqual([["a-z"], ["b-y"]]);
    expect(laidOut.wireTies).not.toEqual(document.wireTies);
  });
});

describe("wire tie operations, history and persistence", () => {
  test("each change is one undoable operation that leaves connectivity identical", () => {
    let runtime = createGraphEditorRuntime({ initialDocument: crossingDocument() });
    const before = connectivity(runtime.document);

    runtime = applyGraphEditorOperation(
      runtime,
      createGraphEditorWireTieOperation({ type: "create", tie: tie("t1", ["a-z", "b-y", "c-x"]) }),
    );
    runtime = applyGraphEditorOperation(
      runtime,
      createGraphEditorWireTieOperation({ type: "move", tieId: "t1", x: 300, y: 500 }),
    );
    expect(runtime.document.wireTies).toEqual([tie("t1", ["a-z", "b-y", "c-x"], 300, 500)]);
    expect(runtime.operationHistory.undoStack.map((entry) => entry.id)).toEqual([
      "graph.wire-tie",
      "graph.wire-tie",
    ]);

    runtime = undoGraphEditorRuntime(runtime);
    expect(runtime.document.wireTies).toEqual([tie("t1", ["a-z", "b-y", "c-x"])]);
    runtime = undoGraphEditorRuntime(runtime);
    expect(runtime.document.wireTies).toBeUndefined();
    runtime = redoGraphEditorRuntime(redoGraphEditorRuntime(runtime));
    expect(runtime.document.wireTies).toEqual([tie("t1", ["a-z", "b-y", "c-x"], 300, 500)]);

    runtime = applyGraphEditorOperation(
      runtime,
      createGraphEditorWireTieOperation({ type: "remove", tieIds: ["t1"] }),
    );
    expect(runtime.document.wireTies).toBeUndefined();
    expect(connectivity(runtime.document)).toEqual(before);

    // Deleting a member edge through the selection operation updates membership too.
    runtime = undoGraphEditorRuntime(runtime);
    runtime = applyGraphEditorOperation(
      runtime,
      createGraphEditorRemoveSelectionOperation({ nodeIds: [], edgeIds: ["b-y"] }),
    );
    expect(runtime.document.wireTies).toEqual([tie("t1", ["a-z", "c-x"], 300, 500)]);
  });

  test("a no-op change records no history", () => {
    const runtime = createGraphEditorRuntime({
      initialDocument: crossingDocument([tie("t1", ["a-z"])]),
    });
    const next = applyGraphEditorOperation(
      runtime,
      createGraphEditorWireTieOperation({ type: "move", tieId: "t1", x: 400, y: 240 }),
    );
    expect(next.canUndo).toBe(false);
    expect(changeGraphEditorWireTies(runtime.document, { type: "untie", edgeIds: ["d-w"] })).toBe(
      runtime.document,
    );
  });

  test("ties serialize deterministically and survive save and reopen", () => {
    const document = normalizeGraphEditorDocument(
      crossingDocument([tie("t1", ["c-x", "a-z", "b-y"], 412, 236)]),
    );
    const text = JSON.stringify(serializeGraphEditorDocument(document, { exportedAt: false }));
    expect(JSON.stringify(serializeGraphEditorDocument(document, { exportedAt: false }))).toBe(
      text,
    );
    const reopened = parseGraphEditorDocumentJson(text);
    expect(reopened.wireTies).toEqual([tie("t1", ["c-x", "a-z", "b-y"], 412, 236)]);
    expect(connectivity(reopened)).toEqual(connectivity(document));
    // Viewport is not part of a tie: pan and zoom never change it.
    const zoomed = { ...document, viewport: { x: -300, y: 80, zoom: 1.5 } };
    expect(
      parseGraphEditorDocumentJson(
        JSON.stringify(serializeGraphEditorDocument(zoomed, { exportedAt: false })),
      ).wireTies,
    ).toEqual(document.wireTies);
    expect(() =>
      parseGraphEditorDocumentJson(
        JSON.stringify(serializeGraphEditorDocument({ ...document, wireTies: [tie("t", ["?"])] })),
      ),
    ).toThrow();
  });

  test("wire tie operations round-trip through the operation log", () => {
    const changes = [
      { type: "create", tie: tie("t1", ["a-z", "b-y"]) },
      { type: "extend", tieId: "t1", edgeIds: ["c-x"] },
      { type: "move", tieId: "t1", x: 10, y: 20 },
      { type: "untie", edgeIds: ["a-z"] },
      { type: "remove", tieIds: ["t1"] },
    ] satisfies GraphEditorWireTieChange[];
    const log = serializeGraphEditorOperationLog(
      changes.map((change) =>
        serializeGraphEditorOperation("graph.wire-tie", { type: "graph.wire-tie", change }),
      ),
    );
    const operations = readGraphEditorOperationLog(JSON.parse(JSON.stringify(log)));
    let runtime = createGraphEditorRuntime({ initialDocument: crossingDocument() });
    const states = operations.map((operation) => {
      runtime = applyGraphEditorOperation(
        runtime,
        graphEditorOperationFromSerializedOperation(operation),
      );
      return runtime.document.wireTies;
    });
    expect(states).toEqual([
      [tie("t1", ["a-z", "b-y"])],
      [tie("t1", ["a-z", "b-y", "c-x"])],
      [tie("t1", ["a-z", "b-y", "c-x"], 10, 20)],
      [tie("t1", ["b-y", "c-x"], 10, 20)],
      undefined,
    ]);
    expect(() =>
      readGraphEditorOperationLog(
        JSON.parse(
          JSON.stringify(
            serializeGraphEditorOperationLog([
              serializeGraphEditorOperation("graph.wire-tie", {
                type: "graph.wire-tie",
                change: { type: "move", tieId: "t1", x: Number.NaN, y: 0 },
              }),
            ]),
          ),
        ),
      ),
    ).toThrow();
  });
});

describe("wire tie routing geometry", () => {
  test("members take ordered slots through the tie; hidden members take none", () => {
    const routes = getGraphCanvasWireTieRoutes(
      [tie("t1", ["a-z", "b-y", "c-x"], 400, 240)],
      new Set(["a-z", "b-y", "c-x"]),
    );
    expect([...routes].map(([edgeId, route]) => [edgeId, route.point.y, route.slot])).toEqual([
      ["a-z", 240 - graphCanvasWireTieSlotSpacing, 0],
      ["b-y", 240, 1],
      ["c-x", 240 + graphCanvasWireTieSlotSpacing, 2],
    ]);
    const visible = getGraphCanvasWireTieRoutes(
      [tie("t1", ["a-z", "b-y", "c-x"], 400, 240)],
      new Set(["a-z", "c-x"]),
    );
    expect([...visible.keys()]).toEqual(["a-z", "c-x"]);
    expect(visible.get("a-z")?.slotCount).toBe(2);
  });

  test("routed paths and culling bounds pass through the tie slot", () => {
    const source = { x: 0, y: 0 };
    const target = { x: 600, y: 0 };
    const waypoint = { x: 300, y: 900 };
    const cubics = getGraphCanvasEdgeCubics(source, target, waypoint);
    expect(cubics).toHaveLength(2);
    expect(cubics[0]![3]).toEqual(waypoint);
    const bounds = getGraphCanvasRoutedEdgeCurveBounds(source, target, waypoint);
    expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(900);
    expect(getGraphCanvasRoutedEdgeCurveBounds(source, target).height).toBeLessThan(100);
  });

  test("a stroke ties the edges it crosses, ordered and placed deterministically", () => {
    const edges = [
      { id: "top", cubics: getGraphCanvasEdgeCubics({ x: 0, y: 0 }, { x: 400, y: 0 }) },
      { id: "middle", cubics: getGraphCanvasEdgeCubics({ x: 0, y: 100 }, { x: 400, y: 100 }) },
      { id: "bottom", cubics: getGraphCanvasEdgeCubics({ x: 0, y: 200 }, { x: 400, y: 200 }) },
    ];
    expect(
      planGraphCanvasWireTieFromStroke(
        { start: { x: 200, y: 150 }, end: { x: 200, y: -20 } },
        edges,
      ),
    ).toEqual({ edgeIds: ["top", "middle"], position: { x: 200, y: 50 } });
    expect(
      planGraphCanvasWireTieFromStroke({ start: { x: 200, y: 20 }, end: { x: 200, y: 80 } }, edges),
    ).toBeNull();
    expect(
      planGraphCanvasWireTieFromEndpoints([
        { id: "low", source: { x: 0, y: 300 }, target: { x: 400, y: 300 } },
        { id: "high", source: { x: 0, y: 0 }, target: { x: 400, y: 100 } },
      ]),
    ).toEqual({ edgeIds: ["high", "low"], position: { x: 200, y: 175 } });
  });

  test("a focused tie owns its arrows and Delete", () => {
    const frame = document.createElement("div");
    frame.dataset.slot = "workflow-builder-wire-tie-frame";
    const band = document.createElement("div");
    frame.append(band);
    expect(isGraphCanvasWireTieKeyboardEvent({ key: "ArrowLeft", target: band })).toBe(true);
    expect(isGraphCanvasWireTieKeyboardEvent({ key: "Delete", target: band })).toBe(true);
    expect(isGraphCanvasWireTieKeyboardEvent({ key: "z", target: band })).toBe(false);
    expect(isGraphCanvasWireTieKeyboardEvent({ key: "Delete", target: document.body })).toBe(false);
  });
});
