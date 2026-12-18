import {
  applyGraphEditorOperation,
  createGraphEditorCollapseGroupsOperation,
  createGraphEditorRuntime,
  describeGraphEditorCollapsedGroup,
  foldGraphEditorSelectionIntoCollapsedGroups,
  getGraphEditorCollapsedGroupHeight,
  getGraphEditorCollapsedGroupIdsForNodes,
  getGraphEditorCollapsedGroupMembership,
  getGraphEditorGroupCollapseProjection,
  getGraphEditorGroupCollapseTargets,
  graphEditorCollapsedGroupHeaderHeight,
  graphEditorCollapsedGroupPortRowHeight,
  graphEditorCollapsedGroupWidth,
  graphEditorOperationFromSerializedOperation,
  layoutGraphEditorDocument,
  moveGraphEditorGroup,
  normalizeGraphEditorDocument,
  parseGraphEditorDocumentJson,
  readGraphEditorOperationLog,
  redoGraphEditorRuntime,
  serializeGraphEditorDocument,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
  setGraphEditorGroupsCollapsed,
  undoGraphEditorRuntime,
  validateGraphEditorDocument,
  type GraphEditorDocument,
} from "@moritzbrantner/graph-editor";
import { describe, expect, test } from "vitest";

const size = { width: 100, height: 40 };
const getNodeBounds = (node: { id: string }) => {
  const found = groupedDocument().nodes.find((candidate) => candidate.id === node.id)!;
  return { x: found.x, y: found.y, ...size };
};

const node = (id: string, x: number, y: number) => ({
  id,
  label: id.toUpperCase(),
  x,
  y,
  inputs: [
    { id: "in", label: "In" },
    { id: "aux", label: "Aux" },
  ],
  outputs: [{ id: "out", label: "Out" }],
});
const edge = (source: string, target: string, targetPort = "in") => ({
  id: `${source}-${target}${targetPort === "in" ? "" : `-${targetPort}`}`,
  sourceNodeId: source,
  sourcePortId: "out",
  targetNodeId: target,
  targetPortId: targetPort,
});

/**
 * `src -> a`, `src -> b` (incoming, two ports), `a -> b` (internal), `b -> sink` (outgoing),
 * `b -> sink2` (outgoing, same port), `a -> other.c` (into a second group), plus an empty group.
 */
function groupedDocument(collapsed: string[] = []): GraphEditorDocument {
  return {
    nodes: [
      node("src", 0, 100),
      node("a", 200, 60),
      node("b", 360, 140),
      node("sink", 600, 100),
      node("sink2", 600, 220),
      node("c", 200, 400),
    ],
    edges: [
      edge("src", "a"),
      edge("src", "b", "aux"),
      edge("a", "b"),
      edge("b", "sink"),
      edge("b", "sink2"),
      edge("a", "c"),
    ],
    groups: [
      { id: "g", label: "Core", nodeIds: ["a", "b"] },
      { id: "other", label: "Other", nodeIds: ["c"] },
      { id: "empty", label: "Empty", nodeIds: [] },
    ].map((group) =>
      collapsed.includes(group.id) ? Object.assign(group, { minimized: true }) : group,
    ),
  };
}

const connectivity = (document: GraphEditorDocument) => ({
  nodes: document.nodes.map(({ id, inputs, outputs }) => ({ id, inputs, outputs })),
  edges: document.edges,
});

describe("collapsed group projection (#162)", () => {
  test("nothing collapsed costs nothing and hides nothing", () => {
    const projection = getGraphEditorGroupCollapseProjection(groupedDocument(), {
      getNodeBounds,
    });
    expect(projection.groups).toEqual([]);
    expect(projection.hiddenNodeIds.size).toBe(0);
    expect(getGraphEditorCollapsedGroupMembership(groupedDocument()).hiddenEdgeIds.size).toBe(0);
  });

  test("a collapsed group hides members and internal edges and keeps every crossing edge", () => {
    const projection = getGraphEditorGroupCollapseProjection(groupedDocument(["g"]), {
      getNodeBounds,
    });
    const [card] = projection.groups;
    expect(projection.groups).toHaveLength(1);
    expect([...projection.hiddenNodeIds]).toEqual(["a", "b"]);
    expect([...projection.hiddenEdgeIds]).toEqual(["a-b"]);
    expect(card).toMatchObject({
      groupId: "g",
      label: "Core",
      nodeIds: ["a", "b"],
      internalEdgeIds: ["a-b"],
      incomingEdgeIds: ["src-a", "src-b-aux"],
      outgoingEdgeIds: ["b-sink", "b-sink2", "a-c"],
    });
    // The card sits at the expanded frame's corner (members + 24px padding).
    expect(card!.expandedBounds).toEqual({ x: 176, y: 36, width: 308, height: 168 });
    expect(card!.bounds).toEqual({
      x: 176,
      y: 36,
      width: graphEditorCollapsedGroupWidth,
      height: getGraphEditorCollapsedGroupHeight(4),
    });
    // Boundary ports: inputs, then outputs, in member then port order. Same-port edges share a
    // row and stay individual edges.
    expect(
      card!.ports.map((port) => [port.id, port.edgeIds, port.nodeLabel, port.portLabel]),
    ).toEqual([
      ["input:a:in", ["src-a"], "A", "In"],
      ["input:b:aux", ["src-b-aux"], "B", "Aux"],
      ["output:a:out", ["a-c"], "A", "Out"],
      ["output:b:out", ["b-sink", "b-sink2"], "B", "Out"],
    ]);
    const rowY = (row: number) =>
      36 +
      graphEditorCollapsedGroupHeaderHeight +
      row * graphEditorCollapsedGroupPortRowHeight +
      graphEditorCollapsedGroupPortRowHeight / 2;
    expect(card!.ports.map((port) => port.point)).toEqual([
      { x: 176, y: rowY(0) },
      { x: 176, y: rowY(1) },
      { x: 176 + graphEditorCollapsedGroupWidth, y: rowY(2) },
      { x: 176 + graphEditorCollapsedGroupWidth, y: rowY(3) },
    ]);
    expect(describeGraphEditorCollapsedGroup(card!)).toBe(
      "2 nodes; 2 incoming and 3 outgoing connections; 1 internal connection hidden",
    );
  });

  test("an edge between two collapsed groups attaches to a port of each", () => {
    const projection = getGraphEditorGroupCollapseProjection(groupedDocument(["g", "other"]), {
      getNodeBounds,
    });
    expect(projection.groups.map((group) => group.groupId)).toEqual(["g", "other"]);
    expect(projection.groupById.get("other")!.ports.map((port) => port.id)).toEqual(["input:c:in"]);
    expect(projection.ports.filter((port) => port.edgeIds.includes("a-c"))).toHaveLength(2);
    expect(describeGraphEditorCollapsedGroup(projection.groupById.get("other")!)).toBe(
      "1 node; 1 incoming and 0 outgoing connections",
    );
  });

  test("empty groups and groups whose members the host hides draw no card", () => {
    const projection = getGraphEditorGroupCollapseProjection(groupedDocument(["empty", "other"]), {
      getNodeBounds,
      hiddenNodeIds: ["c"],
    });
    expect(projection.groups).toEqual([]);
    expect(projection.hiddenNodeIds.size).toBe(0);
  });

  test("the projection is deterministic and follows moved members", () => {
    const document = groupedDocument(["g"]);
    const first = getGraphEditorGroupCollapseProjection(document, { getNodeBounds });
    expect(getGraphEditorGroupCollapseProjection(document, { getNodeBounds })).toEqual(first);
    const moved = moveGraphEditorGroup(document, "g", { x: 40, y: -10 });
    const movedProjection = getGraphEditorGroupCollapseProjection(moved, {
      getNodeBounds: (candidate) => {
        const found = moved.nodes.find((entry) => entry.id === candidate.id)!;
        return { x: found.x, y: found.y, ...size };
      },
    });
    expect(movedProjection.groups[0]!.bounds).toEqual({
      ...first.groups[0]!.bounds,
      x: first.groups[0]!.bounds.x + 40,
      y: first.groups[0]!.bounds.y - 10,
    });
    expect(moved.groups?.find((group) => group.id === "g")?.minimized).toBe(true);
  });
});

describe("collapse state (#162)", () => {
  test("collapse and expand change only presentation, and expand restores exactly", () => {
    const document = normalizeGraphEditorDocument(groupedDocument());
    const collapsed = setGraphEditorGroupsCollapsed(document, ["g"], true);
    expect(collapsed.groups?.find((group) => group.id === "g")?.minimized).toBe(true);
    expect(connectivity(collapsed)).toEqual(connectivity(document));
    expect(collapsed.nodes).toBe(document.nodes);
    expect(setGraphEditorGroupsCollapsed(collapsed, ["g"], true)).toBe(collapsed);
    expect(setGraphEditorGroupsCollapsed(collapsed, ["g"], false)).toEqual(document);
    // Layout ignores presentation: arranging a collapsed document places nodes identically.
    expect(layoutGraphEditorDocument(collapsed).document.nodes).toEqual(
      layoutGraphEditorDocument(document).document.nodes,
    );
  });

  test("one undoable operation per toggle, with coherent selection", () => {
    let runtime = createGraphEditorRuntime({
      initialDocument: normalizeGraphEditorDocument(groupedDocument()),
    });
    const before = runtime.document;
    runtime = applyGraphEditorOperation(
      runtime,
      createGraphEditorCollapseGroupsOperation(["g"], true, {
        selectionBefore: { nodeIds: ["a"], edgeIds: [] },
        selectionAfter: { nodeIds: [], edgeIds: [], groupIds: ["g"] },
      }),
    );
    expect(runtime.operationHistory.undoStack.map((entry) => entry.id)).toEqual([
      "graph.collapse-groups",
    ]);
    expect(runtime.selection.groupIds).toEqual(["g"]);
    runtime = undoGraphEditorRuntime(runtime);
    expect(runtime.document).toEqual(before);
    expect(runtime.selection.nodeIds).toEqual(["a"]);
    runtime = redoGraphEditorRuntime(runtime);
    expect(runtime.document.groups?.find((group) => group.id === "g")?.minimized).toBe(true);
    // Expanding an expanded group records nothing.
    const noop = applyGraphEditorOperation(
      runtime,
      createGraphEditorCollapseGroupsOperation(["other"], false),
    );
    expect(noop.operationHistory.undoStack).toHaveLength(1);
  });

  test("collapse state survives save and reopen, and the operation replays from a log", () => {
    const collapsed = normalizeGraphEditorDocument(groupedDocument(["g"]));
    const text = JSON.stringify(serializeGraphEditorDocument(collapsed, { exportedAt: false }));
    const reopened = parseGraphEditorDocumentJson(text);
    expect(reopened.groups?.find((group) => group.id === "g")?.minimized).toBe(true);
    expect(connectivity(reopened)).toEqual(connectivity(collapsed));
    expect(
      validateGraphEditorDocument({
        ...collapsed,
        groups: [{ id: "g", label: "Core", nodeIds: ["a"], minimized: "yes" }],
      } as unknown as GraphEditorDocument).map((diagnostic) => diagnostic.code),
    ).toContain("invalid-group");

    const log = serializeGraphEditorOperationLog([
      serializeGraphEditorOperation("graph.collapse-groups", {
        type: "graph.collapse-groups",
        groupIds: ["g", "other"],
        collapsed: true,
      }),
      serializeGraphEditorOperation("graph.collapse-groups", {
        type: "graph.collapse-groups",
        groupIds: ["g"],
        collapsed: false,
      }),
    ]);
    let runtime = createGraphEditorRuntime({
      initialDocument: normalizeGraphEditorDocument(groupedDocument()),
    });
    const states = readGraphEditorOperationLog(JSON.parse(JSON.stringify(log))).map((operation) => {
      runtime = applyGraphEditorOperation(
        runtime,
        graphEditorOperationFromSerializedOperation(operation),
      );
      return runtime.document.groups?.filter((group) => group.minimized).map(({ id }) => id);
    });
    expect(states).toEqual([["g", "other"], ["other"]]);
    expect(() =>
      readGraphEditorOperationLog(
        JSON.parse(
          JSON.stringify(
            serializeGraphEditorOperationLog([
              serializeGraphEditorOperation("graph.collapse-groups", {
                type: "graph.collapse-groups",
                groupIds: ["g"],
                collapsed: "yes" as unknown as boolean,
              }),
            ]),
          ),
        ),
      ),
    ).toThrow();
  });

  test("commands target selected groups and the groups of selected nodes", () => {
    const document = groupedDocument(["other"]);
    expect(
      getGraphEditorGroupCollapseTargets(document, { nodeIds: ["b"], edgeIds: [] }, true),
    ).toEqual(["g"]);
    expect(
      getGraphEditorGroupCollapseTargets(
        document,
        { nodeIds: [], edgeIds: [], groupIds: ["g", "other", "empty"] },
        false,
      ),
    ).toEqual(["other"]);
    // Empty groups have nothing to collapse.
    expect(
      getGraphEditorGroupCollapseTargets(
        document,
        { nodeIds: [], edgeIds: [], groupIds: ["empty"] },
        true,
      ),
    ).toEqual([]);
    expect(getGraphEditorCollapsedGroupIdsForNodes(document, ["c", "src"])).toEqual(["other"]);
    expect(getGraphEditorCollapsedGroupIdsForNodes(document, [])).toEqual([]);
  });

  test("selection folds hidden members into their group and drops hidden edges", () => {
    const membership = getGraphEditorCollapsedGroupMembership(groupedDocument(["g"]));
    expect(
      foldGraphEditorSelectionIntoCollapsedGroups(
        { nodeIds: ["a", "src"], edgeIds: ["a-b", "src-a"], primary: { type: "node", id: "a" } },
        membership,
      ),
    ).toEqual({
      nodeIds: ["src"],
      edgeIds: ["src-a"],
      groupIds: ["g"],
      primary: { type: "group", id: "g" },
    });
    const untouched = { nodeIds: ["src"], edgeIds: ["src-a"] };
    expect(foldGraphEditorSelectionIntoCollapsedGroups(untouched, membership)).toBe(untouched);
  });
});
