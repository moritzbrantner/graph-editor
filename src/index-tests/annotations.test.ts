import {
  applyGraphEditorAnnotationChange,
  applyGraphEditorOperation,
  changeGraphEditorAnnotations,
  createGraphEditorAlignOperation,
  createGraphEditorAnnotation,
  createGraphEditorAnnotationId,
  createGraphEditorAnnotationOperation,
  createGraphEditorCommands,
  createGraphEditorLayoutOperation,
  createGraphEditorMoveNodesOperation,
  createGraphEditorNodeSearch,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorRuntime,
  createGraphEditorUngroupOperation,
  followGraphEditorAttachmentsToNodes,
  getGraphCanvasAnnotationAttachCandidates,
  getGraphCanvasRenderedAnnotations,
  getGraphEditorAnnotationTitle,
  graphEditorAnnotationMinSize,
  graphEditorOperationFromSerializedOperation,
  isGraphCanvasAnnotationKeyboardEvent,
  moveGraphEditorGroup,
  normalizeGraphEditorAnnotations,
  normalizeGraphEditorDocument,
  parseGraphEditorDocumentJson,
  readGraphEditorOperationLog,
  redoGraphEditorRuntime,
  removeGraphEditorNode,
  removeGraphEditorSelection,
  serializeGraphEditorDocument,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
  undoGraphEditorRuntime,
  ungroupGraphEditorGroup,
  validateGraphEditorDocument,
  type GraphEditorAnnotation,
  type GraphEditorAnnotationChange,
  type GraphEditorCommandId,
  type GraphEditorDocument,
} from "@moritzbrantner/graph-editor";
import { describe, expect, test } from "vitest";

function note(id: string, overrides: Partial<GraphEditorAnnotation> = {}): GraphEditorAnnotation {
  return { id, text: `Note ${id}`, x: 0, y: 0, width: 200, height: 100, ...overrides };
}

/** Source -> Merge <- Lookup, with Merge and Lookup grouped (#218). */
function annotatedDocument(annotations?: GraphEditorAnnotation[]): GraphEditorDocument {
  return {
    nodes: [
      { id: "source", label: "Source", x: 0, y: 0, outputs: [{ id: "out", label: "Out" }] },
      { id: "lookup", label: "Lookup", x: 0, y: 200, outputs: [{ id: "out", label: "Out" }] },
      {
        id: "merge",
        label: "Merge",
        x: 400,
        y: 100,
        inputs: [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ],
      },
    ],
    edges: [
      {
        id: "source-merge",
        sourceNodeId: "source",
        sourcePortId: "out",
        targetNodeId: "merge",
        targetPortId: "a",
      },
      {
        id: "lookup-merge",
        sourceNodeId: "lookup",
        sourcePortId: "out",
        targetNodeId: "merge",
        targetPortId: "b",
      },
    ],
    groups: [{ id: "enrich", label: "Enrich", nodeIds: ["lookup", "merge"] }],
    ...(annotations ? { annotations } : {}),
  };
}

/** Nodes, ports and Edges: what a host compiles. Notes must never change it. */
function topology(document: GraphEditorDocument) {
  return JSON.stringify({
    edges: document.edges,
    ports: document.nodes.map((node) => node.inputs),
  });
}

describe("canvas notes in the document (#218)", () => {
  test("normalization keeps valid notes, repairs sizes and drops a dangling attachment", () => {
    const normalized = normalizeGraphEditorDocument(
      annotatedDocument([
        note("a", { attachedTo: { type: "node", id: "source" } }),
        note(" b ", { width: 4, height: Number.NaN, text: 42 as unknown as string }),
        note("a"),
        { id: "", text: "", x: 0, y: 0, width: 10, height: 10 },
        note("c", { x: Number.POSITIVE_INFINITY }),
        note("d", { attachedTo: { type: "node", id: "missing" } }),
        note("e", { attachedTo: { type: "group", id: "enrich" }, data: { color: "amber" } }),
      ]),
      { mode: "repair" },
    );
    expect(normalized.annotations).toEqual([
      note("a", { attachedTo: { type: "node", id: "source" } }),
      {
        id: "b",
        text: "",
        x: 0,
        y: 0,
        width: graphEditorAnnotationMinSize.width,
        height: 120,
      },
      note("d"),
      note("e", { attachedTo: { type: "group", id: "enrich" }, data: { color: "amber" } }),
    ]);
    // A document without notes stays without the key.
    expect("annotations" in normalizeGraphEditorDocument(annotatedDocument([]))).toBe(false);
  });

  test("validation reports invalid notes, duplicate ids and missing targets", () => {
    const diagnostics = validateGraphEditorDocument(
      annotatedDocument([
        note("a"),
        note("a"),
        { ...note("b"), width: 0 },
        { ...note("c"), text: undefined as unknown as string },
        note("d", { attachedTo: { type: "group", id: "nope" } }),
        note("e", { attachedTo: { type: "edge", id: "source-merge" } as never }),
      ]),
    );
    expect(diagnostics.map((diagnostic) => [diagnostic.code, diagnostic.path])).toEqual([
      ["duplicate-annotation-id", "$.annotations[1].id"],
      ["invalid-annotation", "$.annotations[2].width"],
      ["invalid-annotation", "$.annotations[3].text"],
      ["missing-annotation-target", "$.annotations[4].attachedTo.id"],
      ["invalid-annotation", "$.annotations[5].attachedTo"],
    ]);
    expect(diagnostics[3]).toMatchObject({ annotationId: "d", groupId: "nope" });
    expect(() =>
      normalizeGraphEditorDocument(
        annotatedDocument([note("x", { attachedTo: { type: "node", id: "gone" } })]),
      ),
    ).toThrow();
  });

  test("notes round-trip through document JSON, independent of the viewport", () => {
    const document = {
      ...annotatedDocument([
        note("free", { text: "Line one\nLine two", x: -40, y: 320, width: 260, height: 140 }),
        note("on-merge", { attachedTo: { type: "node", id: "merge" }, x: 620, y: 100 }),
      ]),
      viewport: { x: -200, y: 40, zoom: 1.4 },
    };
    const text = JSON.stringify(serializeGraphEditorDocument(document, { exportedAt: false }));
    const reopened = parseGraphEditorDocumentJson(text);
    expect(reopened.annotations).toEqual(document.annotations);
    expect(topology(reopened)).toBe(topology(document));
    expect(() =>
      parseGraphEditorDocumentJson(
        JSON.stringify(
          serializeGraphEditorDocument({
            ...document,
            annotations: [note("bad", { attachedTo: { type: "node", id: "missing" } })],
          }),
        ),
      ),
    ).toThrow();
  });
});

describe("note changes (#218)", () => {
  const targets = { nodeIds: new Set(["source", "merge"]), groupIds: new Set(["enrich"]) };

  test("every change kind applies, and a no-op returns the same list", () => {
    const start = [note("n1")];
    const created = applyGraphEditorAnnotationChange(
      start,
      { type: "create", annotation: note("n1", { text: "Second" }) },
      targets,
    );
    // A taken id is made unique.
    expect(created.map((candidate) => candidate.id)).toEqual(["n1", "n1-2"]);
    const edited = applyGraphEditorAnnotationChange(
      start,
      { type: "edit", annotationId: "n1", text: "Edited" },
      targets,
    );
    expect(edited[0]?.text).toBe("Edited");
    const moved = applyGraphEditorAnnotationChange(start, {
      type: "move",
      annotationId: "n1",
      x: 50,
      y: -20,
    });
    expect(moved[0]).toMatchObject({ x: 50, y: -20 });
    const resized = applyGraphEditorAnnotationChange(start, {
      type: "resize",
      annotationId: "n1",
      width: 10,
      height: 400,
    });
    expect(resized[0]).toMatchObject({ width: graphEditorAnnotationMinSize.width, height: 400 });
    const attached = applyGraphEditorAnnotationChange(
      start,
      { type: "attach", annotationId: "n1", target: { type: "group", id: "enrich" } },
      targets,
    );
    expect(attached[0]?.attachedTo).toEqual({ type: "group", id: "enrich" });
    // Attaching to a missing target changes nothing.
    expect(
      applyGraphEditorAnnotationChange(
        start,
        { type: "attach", annotationId: "n1", target: { type: "node", id: "missing" } },
        targets,
      ),
    ).toBe(start);
    const detached = applyGraphEditorAnnotationChange(attached, {
      type: "attach",
      annotationId: "n1",
      target: null,
    });
    expect(detached[0]).toEqual(note("n1"));
    expect(
      applyGraphEditorAnnotationChange(start, { type: "remove", annotationIds: ["n1"] }),
    ).toEqual([]);
    for (const noop of [
      { type: "edit", annotationId: "n1", text: "Note n1" },
      { type: "move", annotationId: "n1", x: 0, y: 0 },
      { type: "move", annotationId: "missing", x: 5, y: 5 },
      { type: "resize", annotationId: "n1", width: 200, height: 100 },
      { type: "attach", annotationId: "n1", target: null },
      { type: "remove", annotationIds: ["missing"] },
    ] satisfies GraphEditorAnnotationChange[]) {
      expect(applyGraphEditorAnnotationChange(start, noop, targets)).toBe(start);
    }
  });

  test("a note change never touches nodes, ports or Edges", () => {
    const document = annotatedDocument();
    const next = changeGraphEditorAnnotations(document, {
      type: "create",
      annotation: note("n1", { attachedTo: { type: "node", id: "merge" } }),
    });
    expect(next.annotations).toHaveLength(1);
    expect(next.nodes).toEqual(document.nodes);
    expect(topology(next)).toBe(topology(document));
    expect(changeGraphEditorAnnotations(next, { type: "remove", annotationIds: ["x"] })).toBe(next);
  });

  test("each completed note edit is one undo step", () => {
    let runtime = createGraphEditorRuntime({ initialDocument: annotatedDocument() });
    const changes: GraphEditorAnnotationChange[] = [
      { type: "create", annotation: note("n1") },
      { type: "edit", annotationId: "n1", text: "Check the join keys" },
      { type: "move", annotationId: "n1", x: 120, y: 340 },
      { type: "resize", annotationId: "n1", width: 300, height: 160 },
      { type: "attach", annotationId: "n1", target: { type: "node", id: "merge" } },
      { type: "remove", annotationIds: ["n1"] },
    ];
    const states = [runtime.document.annotations];
    for (const change of changes) {
      runtime = applyGraphEditorOperation(runtime, createGraphEditorAnnotationOperation(change));
      states.push(runtime.document.annotations);
    }
    expect(states.at(-1)).toBeUndefined();
    expect(states[5]).toEqual([
      {
        ...note("n1", { text: "Check the join keys", x: 120, y: 340, width: 300, height: 160 }),
        attachedTo: { type: "node", id: "merge" },
      },
    ]);
    for (let index = changes.length - 1; index >= 0; index -= 1) {
      runtime = undoGraphEditorRuntime(runtime);
      expect(runtime.document.annotations).toEqual(states[index]);
    }
    runtime = redoGraphEditorRuntime(redoGraphEditorRuntime(runtime));
    expect(runtime.document.annotations?.[0]?.text).toBe("Check the join keys");
  });

  test("note operations round-trip through the operation log and reject bad shapes", () => {
    const changes: GraphEditorAnnotationChange[] = [
      { type: "create", annotation: note("n1", { attachedTo: { type: "group", id: "enrich" } }) },
      { type: "edit", annotationId: "n1", text: "Owned by data" },
      { type: "move", annotationId: "n1", x: 10, y: 20 },
      { type: "resize", annotationId: "n1", width: 240, height: 130 },
      { type: "attach", annotationId: "n1", target: null },
      { type: "remove", annotationIds: ["n1"] },
    ];
    const log = serializeGraphEditorOperationLog(
      changes.map((change) =>
        serializeGraphEditorOperation("graph.annotation", { type: "graph.annotation", change }),
      ),
    );
    let runtime = createGraphEditorRuntime({ initialDocument: annotatedDocument() });
    const states = readGraphEditorOperationLog(JSON.parse(JSON.stringify(log))).map((operation) => {
      runtime = applyGraphEditorOperation(
        runtime,
        graphEditorOperationFromSerializedOperation(operation),
      );
      return runtime.document.annotations;
    });
    expect(states).toEqual([
      [note("n1", { attachedTo: { type: "group", id: "enrich" } })],
      [note("n1", { text: "Owned by data", attachedTo: { type: "group", id: "enrich" } })],
      [
        note("n1", {
          text: "Owned by data",
          x: 10,
          y: 20,
          attachedTo: { type: "group", id: "enrich" },
        }),
      ],
      [
        note("n1", {
          text: "Owned by data",
          x: 10,
          y: 20,
          width: 240,
          height: 130,
          attachedTo: { type: "group", id: "enrich" },
        }),
      ],
      [note("n1", { text: "Owned by data", x: 10, y: 20, width: 240, height: 130 })],
      undefined,
    ]);
    for (const change of [
      { type: "move", annotationId: "n1", x: Number.NaN, y: 0 },
      { type: "resize", annotationId: "n1", width: 0, height: 10 },
      { type: "attach", annotationId: "n1", target: { type: "edge", id: "e" } },
      { type: "edit", annotationId: "", text: "x" },
      { type: "explode", annotationId: "n1" },
    ]) {
      expect(() =>
        readGraphEditorOperationLog(
          JSON.parse(
            JSON.stringify(
              serializeGraphEditorOperationLog([
                serializeGraphEditorOperation("graph.annotation", {
                  type: "graph.annotation",
                  change: change as GraphEditorAnnotationChange,
                }),
              ]),
            ),
          ),
        ),
      ).toThrow();
    }
  });
});

describe("attached notes follow and outlive their targets (#218)", () => {
  const onSource = note("on-source", { x: 240, y: 0, attachedTo: { type: "node", id: "source" } });
  const onGroup = note("on-group", { x: 0, y: -160, attachedTo: { type: "group", id: "enrich" } });
  const onMerge = note("on-merge", { x: 640, y: 100, attachedTo: { type: "node", id: "merge" } });
  const free = note("free", { x: 900, y: 900 });

  test("a group drag moves notes on the group and on its members, never free notes", () => {
    const moved = moveGraphEditorGroup(
      annotatedDocument([onSource, onGroup, onMerge, free]),
      "enrich",
      { x: 30, y: -10 },
    );
    expect(moved.annotations?.map((candidate) => [candidate.id, candidate.x, candidate.y])).toEqual(
      [
        ["on-source", 240, 0],
        ["on-group", 30, -170],
        ["on-merge", 670, 90],
        ["free", 900, 900],
      ],
    );
  });

  test("one member moving moves its own notes but not the group's (rigid)", () => {
    const runtime = applyGraphEditorOperation(
      createGraphEditorRuntime({ initialDocument: annotatedDocument([onGroup, onMerge]) }),
      createGraphEditorMoveNodesOperation({ merge: { x: 420, y: 140 } }),
    );
    expect(runtime.document.annotations).toEqual([onGroup, { ...onMerge, x: 660, y: 140 }]);
  });

  test("layout moves a group's notes by the mean offset, and align moves node notes", () => {
    const document = annotatedDocument([onGroup, onSource]);
    const laidOut = applyGraphEditorOperation(
      createGraphEditorRuntime({ initialDocument: document }),
      createGraphEditorLayoutOperation({ direction: "down" }),
    ).document;
    const previous = new Map(document.nodes.map((node) => [node.id, node]));
    const deltas = ["lookup", "merge"].map((id) => {
      const before = previous.get(id)!;
      const after = laidOut.nodes.find((node) => node.id === id)!;
      return { x: after.x - before.x, y: after.y - before.y };
    });
    const mean = {
      x: Math.round((deltas[0]!.x + deltas[1]!.x) / 2),
      y: Math.round((deltas[0]!.y + deltas[1]!.y) / 2),
    };
    expect(laidOut.annotations?.[0]).toMatchObject({
      x: onGroup.x + mean.x,
      y: onGroup.y + mean.y,
    });
    const sourceAfter = laidOut.nodes.find((node) => node.id === "source")!;
    expect(laidOut.annotations?.[1]).toMatchObject({
      x: onSource.x + sourceAfter.x,
      y: onSource.y + sourceAfter.y,
    });

    const aligned = applyGraphEditorOperation(
      createGraphEditorRuntime({ initialDocument: annotatedDocument([onMerge]) }),
      createGraphEditorAlignOperation("align-top", { nodeIds: ["source", "merge"] }),
    ).document;
    const alignedMerge = aligned.nodes.find((node) => node.id === "merge")!;
    expect(alignedMerge.y).toBe(0);
    expect(aligned.annotations?.[0]).toMatchObject({ x: onMerge.x, y: onMerge.y - 100 });
  });

  test("followGraphEditorAttachmentsToNodes returns the same document when nothing follows", () => {
    const document = annotatedDocument([free]);
    expect(followGraphEditorAttachmentsToNodes(document, document.nodes)).toBe(document);
    const shifted = {
      ...document,
      nodes: document.nodes.map((node) => ({ ...node, x: node.x + 5 })),
    };
    expect(followGraphEditorAttachmentsToNodes(shifted, document.nodes)).toBe(shifted);
  });

  test("deleting a target keeps its notes in place, detached", () => {
    const document = annotatedDocument([onSource, onGroup, onMerge]);
    const withoutSource = removeGraphEditorNode(document, "source");
    expect(withoutSource.annotations).toEqual([
      note("on-source", { x: 240, y: 0 }),
      onGroup,
      onMerge,
    ]);

    const withoutGroup = removeGraphEditorSelection(document, {
      nodeIds: ["lookup", "merge"],
      edgeIds: [],
      groupIds: ["enrich"],
    });
    expect(withoutGroup.annotations?.map((candidate) => candidate.attachedTo)).toEqual([
      { type: "node", id: "source" },
      undefined,
      undefined,
    ]);
    expect(withoutGroup.annotations?.map((candidate) => [candidate.x, candidate.y])).toEqual([
      [240, 0],
      [0, -160],
      [640, 100],
    ]);

    const ungrouped = ungroupGraphEditorGroup(document, "enrich");
    expect(ungrouped.annotations?.[1]).toEqual(note("on-group", { x: 0, y: -160 }));

    // The same through operations: one undo brings the attachment back.
    let runtime = createGraphEditorRuntime({ initialDocument: document });
    runtime = applyGraphEditorOperation(
      runtime,
      createGraphEditorRemoveSelectionOperation({ nodeIds: ["merge"], edgeIds: [] }),
    );
    expect(runtime.document.annotations?.[2]?.attachedTo).toBeUndefined();
    runtime = undoGraphEditorRuntime(runtime);
    expect(runtime.document.annotations).toEqual(document.annotations);
    runtime = applyGraphEditorOperation(runtime, createGraphEditorUngroupOperation(["enrich"]));
    expect(runtime.document.annotations?.[1]?.attachedTo).toBeUndefined();
  });
});

describe("creating notes (#218)", () => {
  test("a new note sits beside its target, else centered in view, never on another note", () => {
    expect(createGraphEditorAnnotationId([note("note"), note("note-2")])).toBe("note-3");
    const beside = createGraphEditorAnnotation([], {
      target: { type: "node", id: "merge" },
      targetBounds: { x: 400, y: 100, width: 240, height: 120 },
    });
    expect(beside).toEqual({
      id: "note",
      text: "",
      x: 664,
      y: 100,
      width: 220,
      height: 120,
      attachedTo: { type: "node", id: "merge" },
    });
    const centered = createGraphEditorAnnotation([], {
      visibleBounds: { x: 0, y: 0, width: 1000, height: 600 },
    });
    expect(centered).toMatchObject({ x: 390, y: 240 });
    const cascaded = createGraphEditorAnnotation(
      [centered, { ...centered, id: "b", x: 414, y: 264 }],
      {
        visibleBounds: { x: 0, y: 0, width: 1000, height: 600 },
      },
    );
    expect(cascaded).toMatchObject({ id: "note-2", x: 438, y: 288 });
    expect(normalizeGraphEditorAnnotations([cascaded])).toEqual([cascaded]);
  });

  test("a note's title is its first non-empty line", () => {
    expect(getGraphEditorAnnotationTitle({ text: "\n  First line \nSecond" })).toBe("First line");
    expect(getGraphEditorAnnotationTitle({ text: "x".repeat(100) }, 10)).toBe(`${"x".repeat(9)}…`);
    expect(getGraphEditorAnnotationTitle({ text: "  " })).toBe("");
  });

  test("Add note is a command that read-only canvases and disabled hosts never run", () => {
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
        "add-note",
        "align-left",
        "align-center-x",
        "align-right",
        "align-top",
        "align-center-y",
        "align-bottom",
        "distribute-horizontal",
        "distribute-vertical",
      ].map((id) => [id, () => {}]),
    ) as Record<GraphEditorCommandId, () => void>;
    const context = (readOnly: boolean) => ({
      document: annotatedDocument(),
      selection: { nodeIds: [], edgeIds: [] },
      readOnly,
    });
    const find = (commands: ReturnType<typeof createGraphEditorCommands>) =>
      commands.find((command) => command.id === "add-note");
    expect(find(createGraphEditorCommands({ context: context(false), actions }))).toMatchObject({
      disabled: false,
      label: "Add note",
      hotkeys: ["Shift+N"],
    });
    expect(find(createGraphEditorCommands({ context: context(true), actions }))?.disabled).toBe(
      true,
    );
    expect(
      find(
        createGraphEditorCommands({
          context: context(false),
          actions,
          disabled: { "add-note": true },
        }),
      )?.disabled,
    ).toBe(true);
  });
});

describe("finding notes (#218)", () => {
  test("node search finds notes by any line of their text and names their target", () => {
    const document = annotatedDocument([
      note("n1", { text: "Rate limits\nThe lookup API allows 10 calls per second" }),
      note("n2", { text: "Join on customer id", attachedTo: { type: "node", id: "merge" } }),
      note("n3", { text: "Owned by data", attachedTo: { type: "group", id: "enrich" } }),
    ]);
    const search = createGraphEditorNodeSearch(document.nodes, {
      groups: document.groups,
      annotations: document.annotations,
    });
    expect(search.size).toBe(6);
    expect(search.search("rate limits").results[0]).toMatchObject({
      kind: "annotation",
      nodeId: "n1",
      label: "Rate limits",
      detail: "Note",
      field: "label",
    });
    expect(search.search("calls per second").results).toEqual([
      expect.objectContaining({ kind: "annotation", nodeId: "n1", field: "keyword" }),
    ]);
    expect(search.search("customer").results[0]).toMatchObject({
      nodeId: "n2",
      detail: "Note on Merge",
    });
    expect(search.search("owned").results[0]).toMatchObject({ detail: "Note on Enrich" });
    // Node results are unchanged and say so.
    expect(search.search("merge").results[0]).toMatchObject({ kind: "node", nodeId: "merge" });
  });
});

describe("notes on the canvas (#218)", () => {
  test("culling keeps intersecting and pinned notes and hides notes on hidden nodes", () => {
    const annotations = [
      note("near", { x: 0, y: 0 }),
      note("far", { x: 5000, y: 5000 }),
      note("pinned", { x: -5000, y: 0 }),
      note("hidden", { attachedTo: { type: "node", id: "secret" } }),
    ];
    expect(
      getGraphCanvasRenderedAnnotations(annotations, {
        hiddenNodeIds: new Set(["secret"]),
        queryBounds: { x: -100, y: -100, width: 800, height: 600 },
        pinnedIds: ["pinned", null],
      }).map((candidate) => candidate.id),
    ).toEqual(["near", "pinned"]);
    // Without culling every visible note renders; at overview a note occupies only its icon.
    expect(getGraphCanvasRenderedAnnotations(annotations).map((candidate) => candidate.id)).toEqual(
      ["near", "far", "pinned", "hidden"],
    );
    expect(
      getGraphCanvasRenderedAnnotations([note("edge", { x: 100, y: 0 })], {
        queryBounds: { x: 200, y: 0, width: 100, height: 100 },
        iconOnly: true,
      }),
    ).toEqual([]);
  });

  test("attach candidates are the nearest nodes and groups, without the current target", () => {
    const candidates = getGraphCanvasAnnotationAttachCandidates(
      note("n", { x: 0, y: 0, width: 100, height: 100, attachedTo: { type: "node", id: "a" } }),
      [
        {
          target: { type: "node", id: "a" },
          label: "A",
          bounds: { x: 0, y: 0, width: 10, height: 10 },
        },
        {
          target: { type: "node", id: "far" },
          label: "Far",
          bounds: { x: 900, y: 0, width: 10, height: 10 },
        },
        {
          target: { type: "group", id: "g" },
          label: "Group",
          bounds: { x: -50, y: -50, width: 400, height: 400 },
        },
        {
          target: { type: "node", id: "b" },
          label: "B",
          bounds: { x: 150, y: 40, width: 10, height: 10 },
        },
      ],
      2,
    );
    expect(candidates.map((candidate) => [candidate.target.id, candidate.distance])).toEqual([
      ["g", 0],
      ["b", 100],
    ]);
  });

  test("a focused note owns its arrows, Enter and Delete", () => {
    const frame = document.createElement("div");
    frame.dataset.slot = "workflow-builder-annotation";
    const body = document.createElement("div");
    frame.append(body);
    for (const key of ["ArrowLeft", "Delete", "Backspace", "Enter", "F2"]) {
      expect(isGraphCanvasAnnotationKeyboardEvent({ key, target: body })).toBe(true);
    }
    expect(isGraphCanvasAnnotationKeyboardEvent({ key: "z", target: body })).toBe(false);
    expect(isGraphCanvasAnnotationKeyboardEvent({ key: "Delete", target: document.body })).toBe(
      false,
    );
  });
});
