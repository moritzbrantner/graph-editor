import {
  createGraphEditorAddEdgeOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorCollapseGroupsOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorLayoutOperation,
  createGraphEditorMoveNodesOperation,
  createGraphEditorPatchOperation,
  createGraphEditorRemoveEdgeOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorUngroupOperation,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorUpdateNodeOperation,
  createGraphEditorUpdateViewportOperation,
  createGraphEditorWireTieOperation
} from "./chunk-CVMZZUQL.js";
import {
  validateGraphEditorDocument
} from "./chunk-52M7KF7U.js";

// src/operation-log.ts
import {
  readEditorOperationLog,
  serializeEditorOperationLog
} from "@moenarch/editor-core/operations";
import { EditorJsonParseError } from "@moenarch/editor-core/serialization";
var graphEditorOperationLogFormat = "@moritzbrantner/graph-editor/operations";
var graphEditorOperationLogSchemaVersion = 1;
var graphEditorOperationTypes = {
  "graph.add-node": true,
  "graph.update-node": true,
  "graph.move-nodes": true,
  "graph.remove-selection": true,
  "graph.add-edge": true,
  "graph.update-edge": true,
  "graph.remove-edge": true,
  "graph.create-group": true,
  "graph.ungroup": true,
  "graph.collapse-groups": true,
  "graph.layout": true,
  "graph.update-viewport": true,
  "graph.replace-document": true,
  "graph.patch": true,
  "graph.wire-tie": true,
  "graph.duplicate-selection": true,
  "graph.paste": true
};
var graphEditorOperationPayloadValidators = {
  "graph.add-node": (payload, path) => {
    assertGraphEditorNodeShape(payload.node, joinPath(path, "node"));
  },
  "graph.update-node": (payload, path) => {
    requireNonEmptyString(payload.nodeId, joinPath(path, "nodeId"), "Node id");
    const patch = requireRecord(payload.patch, joinPath(path, "patch"), "Node patch");
    assertGraphEditorNodePatchShape(patch, joinPath(path, "patch"));
  },
  "graph.move-nodes": (payload, path) => {
    const positions = requireRecord(
      payload.positionsByNodeId,
      joinPath(path, "positionsByNodeId"),
      "Node positions"
    );
    for (const [nodeId, position] of Object.entries(positions)) {
      if (!nodeId.trim()) {
        throwParseIssue(joinPath(path, "positionsByNodeId"), "Node position id is required.");
      }
      assertFinitePoint(position, joinPath(joinPath(path, "positionsByNodeId"), nodeId));
    }
  },
  "graph.remove-selection": (payload, path) => {
    assertGraphEditorSelectionShape(payload.selection, joinPath(path, "selection"));
  },
  "graph.add-edge": (payload, path) => {
    assertGraphEditorEdgeShape(payload.edge, joinPath(path, "edge"));
  },
  "graph.update-edge": (payload, path) => {
    requireNonEmptyString(payload.edgeId, joinPath(path, "edgeId"), "Edge id");
    const patch = requireRecord(payload.patch, joinPath(path, "patch"), "Edge patch");
    assertGraphEditorEdgePatchShape(patch, joinPath(path, "patch"));
  },
  "graph.remove-edge": (payload, path) => {
    requireNonEmptyString(payload.edgeId, joinPath(path, "edgeId"), "Edge id");
  },
  "graph.create-group": (payload, path) => {
    requireStringArray(payload.nodeIds, joinPath(path, "nodeIds"), "Group node ids");
    if (payload.id !== void 0) {
      requireNonEmptyString(payload.id, joinPath(path, "id"), "Group id");
    }
    if (payload.label !== void 0 && typeof payload.label !== "string") {
      throwParseIssue(joinPath(path, "label"), "Group label must be a string.");
    }
  },
  "graph.ungroup": (payload, path) => {
    requireStringArray(payload.groupIds, joinPath(path, "groupIds"), "Group ids");
  },
  "graph.collapse-groups": (payload, path) => {
    requireStringArray(payload.groupIds, joinPath(path, "groupIds"), "Group ids");
    if (typeof payload.collapsed !== "boolean") {
      throwParseIssue(joinPath(path, "collapsed"), "Group collapse state must be a boolean.");
    }
  },
  "graph.layout": (payload, path) => {
    assertGraphEditorLayoutOptionsShape(payload.options, joinPath(path, "options"));
  },
  "graph.update-viewport": (payload, path) => {
    assertGraphEditorViewportShape(payload.viewport, joinPath(path, "viewport"));
  },
  "graph.replace-document": (payload, path) => {
    assertGraphEditorDocumentShape(payload.document, joinPath(path, "document"));
  },
  "graph.patch": (payload, path) => {
    assertGraphEditorPatchShape(payload.patch, joinPath(path, "patch"));
  },
  "graph.wire-tie": (payload, path) => {
    assertGraphEditorWireTieChangeShape(payload.change, joinPath(path, "change"));
  },
  "graph.duplicate-selection": (payload, path) => {
    assertUnsupportedPayloadShape(payload, path);
  },
  "graph.paste": (payload, path) => {
    assertUnsupportedPayloadShape(payload, path);
  }
};
var graphEditorOperationLogAdapter = {
  format: graphEditorOperationLogFormat,
  schemaVersion: graphEditorOperationLogSchemaVersion,
  read(input, path = "") {
    if (!isRecord(input)) {
      throw new EditorJsonParseError([{ path, message: "Graph operation must be an object." }]);
    }
    if (typeof input.id !== "string" || !input.id.trim()) {
      throw new EditorJsonParseError([
        { path: joinPath(path, "id"), message: "Operation id is required." }
      ]);
    }
    if (!isGraphEditorOperationType(input.type)) {
      throw new EditorJsonParseError([
        { path: joinPath(path, "type"), message: "Graph operation type is unsupported." }
      ]);
    }
    const payload = input.payload;
    if (!isRecord(payload) || payload.type !== input.type) {
      throw new EditorJsonParseError([
        {
          path: joinPath(path, "payload.type"),
          message: "Operation payload type must match operation type."
        }
      ]);
    }
    graphEditorOperationPayloadValidators[input.type](payload, joinPath(path, "payload"));
    return input;
  },
  validate(operation) {
    const issues = [];
    if (operation.schemaVersion !== graphEditorOperationLogSchemaVersion) {
      issues.push({
        path: "schemaVersion",
        message: `Expected graph operation schema version ${graphEditorOperationLogSchemaVersion}.`
      });
    }
    if (operation.payload.type === "graph.duplicate-selection" || operation.payload.type === "graph.paste") {
      issues.push({
        path: "payload",
        message: `${operation.payload.type} cannot be replayed without materialized generated ids.`
      });
    }
    return issues;
  }
};
function serializeGraphEditorOperation(type, payload, options = {}) {
  if (payload.type !== type) {
    throw new Error("Graph operation payload type must match operation type.");
  }
  if (type === "graph.duplicate-selection" || type === "graph.paste") {
    throw new Error(`${type} cannot be serialized without materialized generated ids.`);
  }
  const operation = {
    id: options.id ?? type,
    payload,
    schemaVersion: graphEditorOperationLogSchemaVersion,
    type
  };
  if (options.label) {
    operation.label = options.label;
  }
  if (options.origin) {
    operation.origin = options.origin;
  }
  if (options.mergeKey) {
    operation.mergeKey = options.mergeKey;
  }
  if (options.createdAt) {
    operation.createdAt = options.createdAt instanceof Date ? options.createdAt.toISOString() : options.createdAt;
  }
  if (options.metadata) {
    operation.metadata = options.metadata;
  }
  return operation;
}
function serializeGraphEditorOperationLog(operations, options = {}) {
  return serializeEditorOperationLog(operations, {
    format: graphEditorOperationLogFormat,
    schemaVersion: graphEditorOperationLogSchemaVersion,
    ...options
  });
}
function readGraphEditorOperationLog(input, options = {}) {
  return readEditorOperationLog(
    input,
    graphEditorOperationLogAdapter,
    options
  );
}
function graphEditorOperationFromSerializedOperation(operation) {
  const payload = operation.payload;
  const common = {
    label: operation.label,
    mergeKey: operation.mergeKey,
    metadata: operation.metadata,
    origin: operation.origin
  };
  switch (payload.type) {
    case "graph.add-node":
      return { ...createGraphEditorAddNodeOperation({ node: payload.node }), ...common };
    case "graph.update-node":
      return { ...createGraphEditorUpdateNodeOperation(payload.nodeId, payload.patch), ...common };
    case "graph.move-nodes":
      return { ...createGraphEditorMoveNodesOperation(payload.positionsByNodeId), ...common };
    case "graph.remove-selection":
      return { ...createGraphEditorRemoveSelectionOperation(payload.selection), ...common };
    case "graph.add-edge":
      return { ...createGraphEditorAddEdgeOperation({ edge: payload.edge }), ...common };
    case "graph.update-edge":
      return { ...createGraphEditorUpdateEdgeOperation(payload.edgeId, payload.patch), ...common };
    case "graph.remove-edge":
      return { ...createGraphEditorRemoveEdgeOperation(payload.edgeId), ...common };
    case "graph.create-group":
      return {
        ...createGraphEditorCreateGroupOperation(payload.nodeIds, {
          id: payload.id,
          label: payload.label
        }),
        ...common
      };
    case "graph.ungroup":
      return { ...createGraphEditorUngroupOperation(payload.groupIds), ...common };
    case "graph.collapse-groups":
      return {
        ...createGraphEditorCollapseGroupsOperation(payload.groupIds, payload.collapsed),
        ...common
      };
    case "graph.layout":
      return { ...createGraphEditorLayoutOperation(payload.options), ...common };
    case "graph.update-viewport":
      return { ...createGraphEditorUpdateViewportOperation(payload.viewport), ...common };
    case "graph.replace-document":
      return { ...createGraphEditorReplaceDocumentOperation(payload.document), ...common };
    case "graph.patch":
      return { ...createGraphEditorPatchOperation(payload.patch), ...common };
    case "graph.wire-tie":
      return { ...createGraphEditorWireTieOperation(payload.change), ...common };
    case "graph.duplicate-selection":
    case "graph.paste":
      throw new Error(`${payload.type} cannot be replayed without materialized generated ids.`);
    default:
      throw new Error("Unsupported graph operation type.");
  }
}
function isGraphEditorOperationType(value) {
  return typeof value === "string" && Object.hasOwn(graphEditorOperationTypes, value);
}
function assertGraphEditorNodeShape(value, path) {
  const node = requireRecord(value, path, "Node");
  requireNonEmptyString(node.id, joinPath(path, "id"), "Node id");
  if (typeof node.label !== "string") {
    throwParseIssue(joinPath(path, "label"), "Node label must be a string.");
  }
  requireFiniteNumber(node.x, joinPath(path, "x"), "Node x");
  requireFiniteNumber(node.y, joinPath(path, "y"), "Node y");
  if (node.inputs !== void 0) {
    assertGraphEditorPortArrayShape(node.inputs, joinPath(path, "inputs"));
  }
  if (node.outputs !== void 0) {
    assertGraphEditorPortArrayShape(node.outputs, joinPath(path, "outputs"));
  }
}
function assertGraphEditorNodePatchShape(patch, path) {
  if (patch.label !== void 0 && typeof patch.label !== "string") {
    throwParseIssue(joinPath(path, "label"), "Node label must be a string.");
  }
  if (patch.x !== void 0) {
    requireFiniteNumber(patch.x, joinPath(path, "x"), "Node x");
  }
  if (patch.y !== void 0) {
    requireFiniteNumber(patch.y, joinPath(path, "y"), "Node y");
  }
  if (patch.inputs !== void 0) {
    assertGraphEditorPortArrayShape(patch.inputs, joinPath(path, "inputs"));
  }
  if (patch.outputs !== void 0) {
    assertGraphEditorPortArrayShape(patch.outputs, joinPath(path, "outputs"));
  }
}
function assertGraphEditorPortArrayShape(value, path) {
  if (!Array.isArray(value)) {
    throwParseIssue(path, "Node ports must be an array.");
  }
  const canonicalPortIds = /* @__PURE__ */ new Set();
  value.forEach((portValue, index) => {
    const portPath = `${path}.${index}`;
    const port = requireRecord(portValue, portPath, "Port");
    const portIdPath = joinPath(portPath, "id");
    requireNonEmptyString(port.id, portIdPath, "Port id");
    const canonicalPortId = String(port.id).trim();
    if (canonicalPortIds.has(canonicalPortId)) {
      throwParseIssue(portIdPath, `Duplicate port id: ${canonicalPortId}.`);
    }
    canonicalPortIds.add(canonicalPortId);
    if (typeof port.label !== "string") {
      throwParseIssue(joinPath(portPath, "label"), "Port label must be a string.");
    }
  });
}
function assertGraphEditorEdgeShape(value, path) {
  const edge = requireRecord(value, path, "Edge");
  requireNonEmptyString(edge.id, joinPath(path, "id"), "Edge id");
  for (const field of ["sourceNodeId", "sourcePortId", "targetNodeId", "targetPortId"]) {
    requireNonEmptyString(edge[field], joinPath(path, field), `Edge ${field}`);
  }
}
function assertGraphEditorEdgePatchShape(patch, path) {
  for (const field of ["sourceNodeId", "sourcePortId", "targetNodeId", "targetPortId"]) {
    if (patch[field] !== void 0) {
      requireNonEmptyString(patch[field], joinPath(path, field), `Edge ${field}`);
    }
  }
}
function assertGraphEditorSelectionShape(value, path) {
  const selection = requireRecord(value, path, "Selection");
  requireStringArray(selection.nodeIds, joinPath(path, "nodeIds"), "Selection node ids");
  requireStringArray(selection.edgeIds, joinPath(path, "edgeIds"), "Selection edge ids");
  if (selection.groupIds !== void 0) {
    requireStringArray(selection.groupIds, joinPath(path, "groupIds"), "Selection group ids");
  }
  if (selection.primary !== void 0) {
    const primary = requireRecord(
      selection.primary,
      joinPath(path, "primary"),
      "Primary selection"
    );
    if (primary.type !== "node" && primary.type !== "edge" && primary.type !== "group") {
      throwParseIssue(
        joinPath(joinPath(path, "primary"), "type"),
        "Primary selection type is unsupported."
      );
    }
    requireNonEmptyString(
      primary.id,
      joinPath(joinPath(path, "primary"), "id"),
      "Primary selection id"
    );
  }
}
function assertGraphEditorLayoutOptionsShape(value, path) {
  if (value === void 0) {
    return;
  }
  const options = requireRecord(value, path, "Layout options");
  if (options.nodeIds !== void 0) {
    requireStringArray(options.nodeIds, joinPath(path, "nodeIds"), "Layout node ids");
  }
  if (options.pinnedNodeIds !== void 0) {
    requireStringArray(
      options.pinnedNodeIds,
      joinPath(path, "pinnedNodeIds"),
      "Layout pinned node ids"
    );
  }
  if (options.groups !== void 0 && options.groups !== "cluster" && options.groups !== "ignore") {
    throwParseIssue(joinPath(path, "groups"), "Layout group mode is unsupported.");
  }
  if (options.avoidOverlaps !== void 0 && typeof options.avoidOverlaps !== "boolean") {
    throwParseIssue(joinPath(path, "avoidOverlaps"), "Layout avoidOverlaps must be a boolean.");
  }
  if (options.direction !== void 0 && options.direction !== "right" && options.direction !== "down") {
    throwParseIssue(joinPath(path, "direction"), "Layout direction is unsupported.");
  }
  for (const field of [
    "rankSeparation",
    "nodeSeparation",
    "edgeSeparation",
    "marginX",
    "marginY"
  ]) {
    if (options[field] !== void 0) {
      requireFiniteNumber(options[field], joinPath(path, field), `Layout ${field}`);
    }
  }
  for (const field of ["nodeWidth", "nodeHeight"]) {
    if (options[field] !== void 0) {
      requirePositiveFiniteNumber(options[field], joinPath(path, field), `Layout ${field}`);
    }
  }
}
function assertGraphEditorViewportShape(value, path) {
  const viewport = requireRecord(value, path, "Viewport");
  for (const field of ["x", "y", "zoom"]) {
    requireFiniteNumber(viewport[field], joinPath(path, field), `Viewport ${field}`);
  }
}
function assertGraphEditorDocumentShape(value, path) {
  const document = requireRecord(value, path, "Document");
  const diagnostics = validateGraphEditorDocument(document, {
    allowCycles: true,
    allowMissingDeclaredPorts: true,
    allowSelfEdges: true
  });
  if (diagnostics.length > 0) {
    throw new EditorJsonParseError(
      diagnostics.map((diagnostic) => ({
        path: joinGraphDiagnosticPath(path, diagnostic.path),
        message: diagnostic.message
      }))
    );
  }
  const graphDocument = document;
  for (const [index, node] of graphDocument.nodes.entries()) {
    assertGraphEditorNodeShape(node, `${joinPath(path, "nodes")}.${index}`);
  }
  for (const [index, edge] of graphDocument.edges.entries()) {
    assertGraphEditorEdgeShape(edge, `${joinPath(path, "edges")}.${index}`);
  }
}
function assertGraphEditorPatchShape(value, path) {
  if (!Array.isArray(value)) {
    throwParseIssue(path, "Graph patch must be an array.");
  }
  value.forEach((operationValue, index) => {
    const operationPath = `${path}.${index}`;
    const operation = requireRecord(operationValue, operationPath, "Patch operation");
    if (operation.op !== "add" && operation.op !== "remove" && operation.op !== "replace") {
      throwParseIssue(joinPath(operationPath, "op"), "Patch operation type is unsupported.");
    }
    if (!Array.isArray(operation.path) || operation.path.some(
      (segment) => typeof segment !== "string" && typeof segment !== "number" || typeof segment === "number" && !Number.isFinite(segment)
    )) {
      throwParseIssue(
        joinPath(operationPath, "path"),
        "Patch path must contain strings or numbers."
      );
    }
    if ((operation.op === "add" || operation.op === "replace") && !("value" in operation)) {
      throwParseIssue(joinPath(operationPath, "value"), "Patch operation value is required.");
    }
  });
}
function assertUnsupportedPayloadShape(payload, path) {
  if (payload.unsupported !== true) {
    throwParseIssue(joinPath(path, "unsupported"), "Unsupported operation marker must be true.");
  }
  if (payload.reason !== void 0 && typeof payload.reason !== "string") {
    throwParseIssue(joinPath(path, "reason"), "Unsupported operation reason must be a string.");
  }
}
function assertGraphEditorWireTieChangeShape(value, path) {
  const change = requireRecord(value, path, "Wire tie change");
  switch (change.type) {
    case "create": {
      const tie = requireRecord(change.tie, joinPath(path, "tie"), "Wire tie");
      requireNonEmptyString(tie.id, joinPath(joinPath(path, "tie"), "id"), "Wire tie id");
      requireStringArray(tie.edgeIds, joinPath(joinPath(path, "tie"), "edgeIds"), "Wire tie edges");
      requireFiniteNumber(tie.x, joinPath(joinPath(path, "tie"), "x"), "Wire tie x");
      requireFiniteNumber(tie.y, joinPath(joinPath(path, "tie"), "y"), "Wire tie y");
      return;
    }
    case "extend":
      requireNonEmptyString(change.tieId, joinPath(path, "tieId"), "Wire tie id");
      requireStringArray(change.edgeIds, joinPath(path, "edgeIds"), "Wire tie edges");
      return;
    case "move":
      requireNonEmptyString(change.tieId, joinPath(path, "tieId"), "Wire tie id");
      requireFiniteNumber(change.x, joinPath(path, "x"), "Wire tie x");
      requireFiniteNumber(change.y, joinPath(path, "y"), "Wire tie y");
      return;
    case "remove":
      requireStringArray(change.tieIds, joinPath(path, "tieIds"), "Wire tie ids");
      return;
    case "untie":
      requireStringArray(change.edgeIds, joinPath(path, "edgeIds"), "Untied edges");
      return;
    default:
      throwParseIssue(joinPath(path, "type"), "Unsupported wire tie change type.");
  }
}
function assertFinitePoint(value, path) {
  const point = requireRecord(value, path, "Node position");
  requireFiniteNumber(point.x, joinPath(path, "x"), "Node position x");
  requireFiniteNumber(point.y, joinPath(path, "y"), "Node position y");
}
function requireRecord(value, path, label) {
  if (!isRecord(value)) {
    throwParseIssue(path, `${label} must be an object.`);
  }
  return value;
}
function requireNonEmptyString(value, path, label) {
  if (typeof value !== "string" || !value.trim()) {
    throwParseIssue(path, `${label} must be a non-empty string.`);
  }
}
function requireStringArray(value, path, label) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item.trim())) {
    throwParseIssue(path, `${label} must be an array of non-empty strings.`);
  }
}
function requireFiniteNumber(value, path, label) {
  if (!Number.isFinite(value)) {
    throwParseIssue(path, `${label} must be a finite number.`);
  }
}
function requirePositiveFiniteNumber(value, path, label) {
  if (!Number.isFinite(value) || Number(value) <= 0) {
    throwParseIssue(path, `${label} must be a positive finite number.`);
  }
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function joinGraphDiagnosticPath(root, diagnosticPath) {
  return diagnosticPath === "$" ? root : `${root}${diagnosticPath.slice(1)}`;
}
function joinPath(root, segment) {
  return root ? `${root}.${segment}` : segment;
}
function throwParseIssue(path, message) {
  throw new EditorJsonParseError([{ path, message }]);
}

export {
  graphEditorOperationLogFormat,
  graphEditorOperationLogSchemaVersion,
  graphEditorOperationLogAdapter,
  serializeGraphEditorOperation,
  serializeGraphEditorOperationLog,
  readGraphEditorOperationLog,
  graphEditorOperationFromSerializedOperation
};
