import { describe, expect, test } from "vitest";

import {
  applyGraphEditorOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorAlignOperation,
  createGraphEditorAnnotationOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorLayoutOperation,
  createGraphEditorMoveNodesOperation,
  createGraphEditorPatchOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorRuntime,
  createGraphEditorUpdateNodeOperation,
  createGraphEditorWireTieOperation,
  type GraphEditorDocument,
  type GraphEditorOperation,
} from "@moritzbrantner/graph-editor";

const node = (id: string, x = 0) => ({
  id,
  label: id,
  x,
  y: x,
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out" }],
});
const edge = (sourceNodeId: string, targetNodeId: string, sourcePortId = "out") => ({
  id: `${sourceNodeId}-${targetNodeId}`,
  sourceNodeId,
  sourcePortId,
  targetNodeId,
  targetPortId: "in",
});

/** A state machine: a cycle, a self transition, and an edge from an undeclared port. */
const stateMachine: GraphEditorDocument = {
  nodes: [node("a"), node("b", 100), node("c", 200)],
  edges: [edge("a", "b"), edge("b", "a"), edge("a", "a"), edge("b", "c", "undeclared")],
};
const permissive = { allowCycles: true, allowSelfEdges: true, allowMissingDeclaredPorts: true };

const operations: Record<string, GraphEditorOperation> = {
  "add node": createGraphEditorAddNodeOperation({ node: node("d", 300) }),
  "update node": createGraphEditorUpdateNodeOperation("c", { label: "Done" }),
  "move nodes": createGraphEditorMoveNodesOperation({ c: { x: 9, y: 9 } }),
  "create group": createGraphEditorCreateGroupOperation(["a", "b"]),
  "duplicate selection": createGraphEditorDuplicateSelectionOperation({
    nodeIds: ["a"],
    edgeIds: [],
  }),
  align: createGraphEditorAlignOperation("align-left", { nodeIds: ["a", "b"] }),
  layout: createGraphEditorLayoutOperation(),
  "wire tie": createGraphEditorWireTieOperation({
    type: "create",
    tie: { id: "tie", edgeIds: ["a-b"], x: 1, y: 1 },
  }),
  annotation: createGraphEditorAnnotationOperation({
    type: "create",
    annotation: { id: "note", text: "Hi", x: 0, y: 0, width: 200, height: 100 },
  }),
  patch: createGraphEditorPatchOperation([
    { op: "replace", path: ["nodes", 2, "label"], value: "Done" },
  ]),
  "replace document": createGraphEditorReplaceDocumentOperation({
    ...stateMachine,
    nodes: [...stateMachine.nodes, node("d", 300)],
  }),
};

describe("operations under the runtime's validation options", () => {
  test.each(Object.entries(operations))("%s keeps permitted edges", (_name, operation) => {
    const runtime = createGraphEditorRuntime({
      initialDocument: stateMachine,
      validationOptions: permissive,
    });
    const next = applyGraphEditorOperation(runtime, operation);

    expect(next.canUndo).toBe(true);
    expect(next.document).not.toEqual(runtime.document);
    expect(next.document.edges).toEqual(expect.arrayContaining(stateMachine.edges));
  });

  test("removing a node leaves the other permitted edges", () => {
    const runtime = createGraphEditorRuntime({
      initialDocument: stateMachine,
      validationOptions: permissive,
    });
    const next = applyGraphEditorOperation(
      runtime,
      createGraphEditorRemoveSelectionOperation({ nodeIds: ["c"], edgeIds: [] }),
    );
    expect(next.document.nodes.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(next.document.edges).toEqual(stateMachine.edges.slice(0, 3));
  });

  test("a runtime without options still refuses them", () => {
    const runtime = createGraphEditorRuntime({
      initialDocument: { nodes: stateMachine.nodes, edges: [edge("a", "b")] },
    });
    const next = applyGraphEditorOperation(
      runtime,
      createGraphEditorReplaceDocumentOperation(stateMachine),
    );
    expect(next.document.edges.map(({ id }) => id)).not.toContain("a-a");
  });
});
