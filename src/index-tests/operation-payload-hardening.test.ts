import { describe, expect, test } from "vitest";

import { EditorJsonParseError } from "@moenarch/editor-core/serialization";
import { readGraphEditorOperationLog } from "@moritzbrantner/graph-editor";

const operationLogEnvelope = (type: string, payload: Record<string, unknown>) => ({
  format: "@moritzbrantner/graph-editor/operations",
  operations: [
    {
      id: "operation",
      type,
      schemaVersion: 1,
      payload: { type, ...payload },
    },
  ],
  schemaVersion: 1,
});

describe("graph operation payload hardening", () => {
  test.each([
    ["graph.add-node", { node: null }, "Node must be an object."],
    ["graph.update-node", { nodeId: "", patch: {} }, "Node id must be a non-empty string."],
    [
      "graph.move-nodes",
      { positionsByNodeId: { node: { x: Number.NaN, y: 0 } } },
      "Node position x must be a finite number.",
    ],
    [
      "graph.remove-selection",
      { selection: { nodeIds: [], edgeIds: "bad" } },
      "Selection edge ids must be an array of non-empty strings.",
    ],
    [
      "graph.add-edge",
      {
        edge: {
          id: "edge",
          sourceNodeId: "source",
          sourcePortId: "out",
          targetNodeId: "target",
          targetPortId: "",
        },
      },
      "Edge targetPortId must be a non-empty string.",
    ],
    ["graph.update-edge", { edgeId: "edge", patch: [] }, "Edge patch must be an object."],
    ["graph.remove-edge", { edgeId: "" }, "Edge id must be a non-empty string."],
    [
      "graph.create-group",
      { nodeIds: ["node", 42] },
      "Group node ids must be an array of non-empty strings.",
    ],
    ["graph.ungroup", { groupIds: "group" }, "Group ids must be an array of non-empty strings."],
    [
      "graph.layout",
      { options: { nodeWidth: () => 10 } },
      "Layout nodeWidth must be a positive finite number.",
    ],
    [
      "graph.update-viewport",
      { viewport: { x: 0, y: 0, zoom: Number.POSITIVE_INFINITY } },
      "Viewport zoom must be a finite number.",
    ],
    [
      "graph.replace-document",
      { document: { nodes: [], edges: "bad" } },
      "Graph document edges must be an array",
    ],
    ["graph.patch", { patch: {} }, "Graph patch must be an array."],
    [
      "graph.duplicate-selection",
      { unsupported: false },
      "Unsupported operation marker must be true.",
    ],
    [
      "graph.paste",
      { unsupported: true, reason: 42 },
      "Unsupported operation reason must be a string.",
    ],
  ])("rejects malformed %s payloads before replay", (type, payload, message) => {
    expect(() => readGraphEditorOperationLog(operationLogEnvelope(type, payload))).toThrow(message);
  });

  test.each([
    [
      "blank operation id",
      { ...operationLogEnvelope("graph.remove-edge", { edgeId: "edge" }).operations[0], id: " " },
      { path: "operations.0.id", message: "Operation id is required." },
    ],
    [
      "mismatched payload type",
      { ...operationLogEnvelope("graph.remove-edge", {}).operations[0], type: "graph.add-edge" },
      {
        path: "operations.0.payload.type",
        message: "Operation payload type must match operation type.",
      },
    ],
    [
      "unlabelled port",
      operationLogEnvelope("graph.add-node", {
        node: { id: "n", label: "N", x: 0, y: 0, inputs: [{ id: "a", label: "A" }, { id: "b" }] },
      }).operations[0],
      { path: "operations.0.payload.node.inputs.1.label", message: "Port label must be a string." },
    ],
    [
      "duplicate trimmed port id",
      operationLogEnvelope("graph.update-node", {
        nodeId: "n",
        patch: {
          outputs: [
            { id: "out", label: "A" },
            { id: " out ", label: "B" },
          ],
        },
      }).operations[0],
      { path: "operations.0.payload.patch.outputs.1.id", message: "Duplicate port id: out." },
    ],
    [
      "whitespace-only group id",
      operationLogEnvelope("graph.ungroup", { groupIds: ["group", "  "] }).operations[0],
      {
        path: "operations.0.payload.groupIds",
        message: "Group ids must be an array of non-empty strings.",
      },
    ],
    [
      "non-boolean collapse state",
      operationLogEnvelope("graph.collapse-groups", { groupIds: ["group"], collapsed: "yes" })
        .operations[0],
      {
        path: "operations.0.payload.collapsed",
        message: "Group collapse state must be a boolean.",
      },
    ],
    [
      "non-finite position",
      operationLogEnvelope("graph.move-nodes", {
        positionsByNodeId: { node: { x: 0, y: "1" } },
      }).operations[0],
      {
        path: "operations.0.payload.positionsByNodeId.node.y",
        message: "Node position y must be a finite number.",
      },
    ],
    [
      "unsupported patch operation",
      operationLogEnvelope("graph.patch", { patch: [{ op: "move", path: [] }] }).operations[0],
      { path: "operations.0.payload.patch.0.op", message: "Patch operation type is unsupported." },
    ],
    [
      "non-finite wire tie coordinate",
      operationLogEnvelope("graph.wire-tie", {
        change: { type: "create", tie: { id: "tie", edgeIds: ["edge"], x: 0, y: Number.NaN } },
      }).operations[0],
      { path: "operations.0.payload.change.tie.y", message: "Wire tie y must be a finite number." },
    ],
  ])("reports the %s issue at its exact path", (_case, operation, issue) => {
    let caught: unknown;
    try {
      readGraphEditorOperationLog({
        ...operationLogEnvelope("graph.remove-edge", {}),
        operations: [operation],
      });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(EditorJsonParseError);
    expect((caught as EditorJsonParseError).issues).toEqual([issue]);
  });

  test("keeps semantic cycle policy outside serialized payload shape validation", () => {
    const document = {
      nodes: [
        {
          id: "a",
          label: "A",
          x: 0,
          y: 0,
          inputs: [{ id: "in", label: "In" }],
          outputs: [{ id: "out", label: "Out" }],
        },
        {
          id: "b",
          label: "B",
          x: 240,
          y: 0,
          inputs: [{ id: "in", label: "In" }],
          outputs: [{ id: "out", label: "Out" }],
        },
      ],
      edges: [
        {
          id: "a-b",
          sourceNodeId: "a",
          sourcePortId: "out",
          targetNodeId: "b",
          targetPortId: "in",
        },
        {
          id: "b-a",
          sourceNodeId: "b",
          sourcePortId: "out",
          targetNodeId: "a",
          targetPortId: "in",
        },
      ],
    };

    expect(
      readGraphEditorOperationLog(operationLogEnvelope("graph.replace-document", { document })),
    ).toHaveLength(1);
  });
});
