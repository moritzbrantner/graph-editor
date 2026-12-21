import {
  createGraphEditorAddEdgeOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorAlignOperation,
  createGraphEditorAnnotationOperation,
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
} from "./chunk-ARCLFGGT.js";
import {
  graphEditorAlignModes
} from "./chunk-H4X7APS4.js";
import {
  validateGraphEditorDocument
} from "./chunk-LRCI3VCP.js";

// src/operation-log.ts
import {
  readEditorOperationLog,
  serializeEditorOperationLog
} from "@moenarch/editor-core/operations";
import { isEditorRecord } from "@moenarch/editor-core/json";
import {
  EditorJsonParseError,
  joinEditorParsePath,
  requireEditorArray,
  requireEditorBoolean,
  requireEditorFiniteNumber,
  requireEditorRecord,
  requireEditorString,
  requireEditorStringArray,
  throwEditorParseIssue
} from "@moenarch/editor-core/serialization";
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
  "graph.align": true,
  "graph.update-viewport": true,
  "graph.replace-document": true,
  "graph.patch": true,
  "graph.wire-tie": true,
  "graph.annotation": true,
  "graph.duplicate-selection": true,
  "graph.paste": true
};
var graphEditorOperationPayloadValidators = {
  "graph.add-node": (payload, path) => {
    assertGraphEditorNodeShape(payload.node, joinEditorParsePath(path, "node"));
  },
  "graph.update-node": (payload, path) => {
    requireEditorString(payload.nodeId, joinEditorParsePath(path, "nodeId"), {
      nonEmpty: "trimmed",
      message: "Node id must be a non-empty string."
    });
    const patch = requireEditorRecord(payload.patch, joinEditorParsePath(path, "patch"), {
      message: "Node patch must be an object."
    });
    assertGraphEditorNodePatchShape(patch, joinEditorParsePath(path, "patch"));
  },
  "graph.move-nodes": (payload, path) => {
    const positions = requireEditorRecord(
      payload.positionsByNodeId,
      joinEditorParsePath(path, "positionsByNodeId"),
      { message: "Node positions must be an object." }
    );
    for (const [nodeId, position] of Object.entries(positions)) {
      if (!nodeId.trim()) {
        throwEditorParseIssue(
          joinEditorParsePath(path, "positionsByNodeId"),
          "Node position id is required."
        );
      }
      assertFinitePoint(
        position,
        joinEditorParsePath(joinEditorParsePath(path, "positionsByNodeId"), nodeId)
      );
    }
  },
  "graph.remove-selection": (payload, path) => {
    assertGraphEditorSelectionShape(payload.selection, joinEditorParsePath(path, "selection"));
  },
  "graph.add-edge": (payload, path) => {
    assertGraphEditorEdgeShape(payload.edge, joinEditorParsePath(path, "edge"));
  },
  "graph.update-edge": (payload, path) => {
    requireEditorString(payload.edgeId, joinEditorParsePath(path, "edgeId"), {
      nonEmpty: "trimmed",
      message: "Edge id must be a non-empty string."
    });
    const patch = requireEditorRecord(payload.patch, joinEditorParsePath(path, "patch"), {
      message: "Edge patch must be an object."
    });
    assertGraphEditorEdgePatchShape(patch, joinEditorParsePath(path, "patch"));
  },
  "graph.remove-edge": (payload, path) => {
    requireEditorString(payload.edgeId, joinEditorParsePath(path, "edgeId"), {
      nonEmpty: "trimmed",
      message: "Edge id must be a non-empty string."
    });
  },
  "graph.create-group": (payload, path) => {
    requireEditorStringArray(payload.nodeIds, joinEditorParsePath(path, "nodeIds"), {
      nonEmpty: "trimmed",
      message: "Group node ids must be an array of non-empty strings."
    });
    if (payload.id !== void 0) {
      requireEditorString(payload.id, joinEditorParsePath(path, "id"), {
        nonEmpty: "trimmed",
        message: "Group id must be a non-empty string."
      });
    }
    if (payload.label !== void 0) {
      requireEditorString(payload.label, joinEditorParsePath(path, "label"), {
        message: "Group label must be a string."
      });
    }
  },
  "graph.ungroup": (payload, path) => {
    requireEditorStringArray(payload.groupIds, joinEditorParsePath(path, "groupIds"), {
      nonEmpty: "trimmed",
      message: "Group ids must be an array of non-empty strings."
    });
  },
  "graph.collapse-groups": (payload, path) => {
    requireEditorStringArray(payload.groupIds, joinEditorParsePath(path, "groupIds"), {
      nonEmpty: "trimmed",
      message: "Group ids must be an array of non-empty strings."
    });
    requireEditorBoolean(payload.collapsed, joinEditorParsePath(path, "collapsed"), {
      message: "Group collapse state must be a boolean."
    });
  },
  "graph.layout": (payload, path) => {
    assertGraphEditorLayoutOptionsShape(payload.options, joinEditorParsePath(path, "options"));
  },
  "graph.align": (payload, path) => {
    assertGraphEditorAlignPayloadShape(payload, path);
  },
  "graph.update-viewport": (payload, path) => {
    assertGraphEditorViewportShape(payload.viewport, joinEditorParsePath(path, "viewport"));
  },
  "graph.replace-document": (payload, path) => {
    assertGraphEditorDocumentShape(payload.document, joinEditorParsePath(path, "document"));
  },
  "graph.patch": (payload, path) => {
    assertGraphEditorPatchShape(payload.patch, joinEditorParsePath(path, "patch"));
  },
  "graph.wire-tie": (payload, path) => {
    assertGraphEditorWireTieChangeShape(payload.change, joinEditorParsePath(path, "change"));
  },
  "graph.annotation": (payload, path) => {
    assertGraphEditorAnnotationChangeShape(payload.change, joinEditorParsePath(path, "change"));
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
    const operation = requireEditorRecord(input, path, {
      message: "Graph operation must be an object."
    });
    requireEditorString(operation.id, joinEditorParsePath(path, "id"), {
      nonEmpty: "trimmed",
      message: "Operation id is required."
    });
    if (!isGraphEditorOperationType(operation.type)) {
      throwEditorParseIssue(
        joinEditorParsePath(path, "type"),
        "Graph operation type is unsupported."
      );
    }
    const payload = operation.payload;
    if (!isEditorRecord(payload) || payload.type !== operation.type) {
      throwEditorParseIssue(
        joinEditorParsePath(path, "payload.type"),
        "Operation payload type must match operation type."
      );
    }
    graphEditorOperationPayloadValidators[operation.type](
      payload,
      joinEditorParsePath(path, "payload")
    );
    return operation;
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
    case "graph.align":
      return {
        ...createGraphEditorAlignOperation(payload.mode, {
          nodeIds: payload.nodeIds,
          groupIds: payload.groupIds,
          pinnedNodeIds: payload.pinnedNodeIds,
          layoutOptions: payload.layoutOptions
        }),
        ...common
      };
    case "graph.update-viewport":
      return { ...createGraphEditorUpdateViewportOperation(payload.viewport), ...common };
    case "graph.replace-document":
      return { ...createGraphEditorReplaceDocumentOperation(payload.document), ...common };
    case "graph.patch":
      return { ...createGraphEditorPatchOperation(payload.patch), ...common };
    case "graph.wire-tie":
      return { ...createGraphEditorWireTieOperation(payload.change), ...common };
    case "graph.annotation":
      return { ...createGraphEditorAnnotationOperation(payload.change), ...common };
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
  const node = requireEditorRecord(value, path, { message: "Node must be an object." });
  requireEditorString(node.id, joinEditorParsePath(path, "id"), {
    nonEmpty: "trimmed",
    message: "Node id must be a non-empty string."
  });
  requireEditorString(node.label, joinEditorParsePath(path, "label"), {
    message: "Node label must be a string."
  });
  requireEditorFiniteNumber(node.x, joinEditorParsePath(path, "x"), {
    message: "Node x must be a finite number."
  });
  requireEditorFiniteNumber(node.y, joinEditorParsePath(path, "y"), {
    message: "Node y must be a finite number."
  });
  if (node.inputs !== void 0) {
    assertGraphEditorPortArrayShape(node.inputs, joinEditorParsePath(path, "inputs"));
  }
  if (node.outputs !== void 0) {
    assertGraphEditorPortArrayShape(node.outputs, joinEditorParsePath(path, "outputs"));
  }
}
function assertGraphEditorNodePatchShape(patch, path) {
  if (patch.label !== void 0) {
    requireEditorString(patch.label, joinEditorParsePath(path, "label"), {
      message: "Node label must be a string."
    });
  }
  if (patch.x !== void 0) {
    requireEditorFiniteNumber(patch.x, joinEditorParsePath(path, "x"), {
      message: "Node x must be a finite number."
    });
  }
  if (patch.y !== void 0) {
    requireEditorFiniteNumber(patch.y, joinEditorParsePath(path, "y"), {
      message: "Node y must be a finite number."
    });
  }
  if (patch.inputs !== void 0) {
    assertGraphEditorPortArrayShape(patch.inputs, joinEditorParsePath(path, "inputs"));
  }
  if (patch.outputs !== void 0) {
    assertGraphEditorPortArrayShape(patch.outputs, joinEditorParsePath(path, "outputs"));
  }
}
function assertGraphEditorPortArrayShape(value, path) {
  const ports = requireEditorArray(value, path, { message: "Node ports must be an array." });
  const canonicalPortIds = /* @__PURE__ */ new Set();
  ports.forEach((portValue, index) => {
    const portPath = joinEditorParsePath(path, index);
    const port = requireEditorRecord(portValue, portPath, { message: "Port must be an object." });
    const portIdPath = joinEditorParsePath(portPath, "id");
    const canonicalPortId = requireEditorString(port.id, portIdPath, {
      nonEmpty: "trimmed",
      message: "Port id must be a non-empty string."
    }).trim();
    if (canonicalPortIds.has(canonicalPortId)) {
      throwEditorParseIssue(portIdPath, `Duplicate port id: ${canonicalPortId}.`);
    }
    canonicalPortIds.add(canonicalPortId);
    requireEditorString(port.label, joinEditorParsePath(portPath, "label"), {
      message: "Port label must be a string."
    });
  });
}
function assertGraphEditorEdgeShape(value, path) {
  const edge = requireEditorRecord(value, path, { message: "Edge must be an object." });
  requireEditorString(edge.id, joinEditorParsePath(path, "id"), {
    nonEmpty: "trimmed",
    message: "Edge id must be a non-empty string."
  });
  for (const field of ["sourceNodeId", "sourcePortId", "targetNodeId", "targetPortId"]) {
    requireEditorString(edge[field], joinEditorParsePath(path, field), {
      nonEmpty: "trimmed",
      message: `Edge ${field} must be a non-empty string.`
    });
  }
}
function assertGraphEditorEdgePatchShape(patch, path) {
  for (const field of ["sourceNodeId", "sourcePortId", "targetNodeId", "targetPortId"]) {
    if (patch[field] !== void 0) {
      requireEditorString(patch[field], joinEditorParsePath(path, field), {
        nonEmpty: "trimmed",
        message: `Edge ${field} must be a non-empty string.`
      });
    }
  }
}
function assertGraphEditorSelectionShape(value, path) {
  const selection = requireEditorRecord(value, path, { message: "Selection must be an object." });
  requireEditorStringArray(selection.nodeIds, joinEditorParsePath(path, "nodeIds"), {
    nonEmpty: "trimmed",
    message: "Selection node ids must be an array of non-empty strings."
  });
  requireEditorStringArray(selection.edgeIds, joinEditorParsePath(path, "edgeIds"), {
    nonEmpty: "trimmed",
    message: "Selection edge ids must be an array of non-empty strings."
  });
  if (selection.groupIds !== void 0) {
    requireEditorStringArray(selection.groupIds, joinEditorParsePath(path, "groupIds"), {
      nonEmpty: "trimmed",
      message: "Selection group ids must be an array of non-empty strings."
    });
  }
  if (selection.primary !== void 0) {
    const primary = requireEditorRecord(selection.primary, joinEditorParsePath(path, "primary"), {
      message: "Primary selection must be an object."
    });
    if (primary.type !== "node" && primary.type !== "edge" && primary.type !== "group") {
      throwEditorParseIssue(
        joinEditorParsePath(joinEditorParsePath(path, "primary"), "type"),
        "Primary selection type is unsupported."
      );
    }
    requireEditorString(
      primary.id,
      joinEditorParsePath(joinEditorParsePath(path, "primary"), "id"),
      {
        nonEmpty: "trimmed",
        message: "Primary selection id must be a non-empty string."
      }
    );
  }
}
function assertGraphEditorLayoutOptionsShape(value, path) {
  if (value === void 0) {
    return;
  }
  const options = requireEditorRecord(value, path, {
    message: "Layout options must be an object."
  });
  if (options.nodeIds !== void 0) {
    requireEditorStringArray(options.nodeIds, joinEditorParsePath(path, "nodeIds"), {
      nonEmpty: "trimmed",
      message: "Layout node ids must be an array of non-empty strings."
    });
  }
  if (options.pinnedNodeIds !== void 0) {
    requireEditorStringArray(options.pinnedNodeIds, joinEditorParsePath(path, "pinnedNodeIds"), {
      nonEmpty: "trimmed",
      message: "Layout pinned node ids must be an array of non-empty strings."
    });
  }
  if (options.groups !== void 0 && options.groups !== "cluster" && options.groups !== "ignore") {
    throwEditorParseIssue(joinEditorParsePath(path, "groups"), "Layout group mode is unsupported.");
  }
  if (options.avoidOverlaps !== void 0) {
    requireEditorBoolean(options.avoidOverlaps, joinEditorParsePath(path, "avoidOverlaps"), {
      message: "Layout avoidOverlaps must be a boolean."
    });
  }
  if (options.direction !== void 0 && options.direction !== "right" && options.direction !== "down") {
    throwEditorParseIssue(
      joinEditorParsePath(path, "direction"),
      "Layout direction is unsupported."
    );
  }
  for (const field of [
    "rankSeparation",
    "nodeSeparation",
    "edgeSeparation",
    "marginX",
    "marginY"
  ]) {
    if (options[field] !== void 0) {
      requireEditorFiniteNumber(options[field], joinEditorParsePath(path, field), {
        message: `Layout ${field} must be a finite number.`
      });
    }
  }
  for (const field of ["nodeWidth", "nodeHeight"]) {
    if (options[field] !== void 0) {
      requirePositiveFiniteNumber(
        options[field],
        joinEditorParsePath(path, field),
        `Layout ${field}`
      );
    }
  }
}
function assertGraphEditorAlignPayloadShape(payload, path) {
  if (typeof payload.mode !== "string" || !graphEditorAlignModes.includes(payload.mode)) {
    throwEditorParseIssue(joinEditorParsePath(path, "mode"), "Align mode is unsupported.");
  }
  requireEditorStringArray(payload.nodeIds, joinEditorParsePath(path, "nodeIds"), {
    nonEmpty: "trimmed",
    message: "Align node ids must be an array of non-empty strings."
  });
  for (const field of ["groupIds", "pinnedNodeIds"]) {
    if (payload[field] !== void 0) {
      requireEditorStringArray(payload[field], joinEditorParsePath(path, field), {
        nonEmpty: "trimmed",
        message: `Align ${field} must be an array of non-empty strings.`
      });
    }
  }
  if (payload.layoutOptions !== void 0) {
    const layoutOptions = requireEditorRecord(
      payload.layoutOptions,
      joinEditorParsePath(path, "layoutOptions"),
      { message: "Align layout options must be an object." }
    );
    if (layoutOptions.showPortColumnHeaders !== void 0) {
      requireEditorBoolean(
        layoutOptions.showPortColumnHeaders,
        joinEditorParsePath(joinEditorParsePath(path, "layoutOptions"), "showPortColumnHeaders"),
        { message: "Align showPortColumnHeaders must be a boolean." }
      );
    }
  }
}
function assertGraphEditorViewportShape(value, path) {
  const viewport = requireEditorRecord(value, path, { message: "Viewport must be an object." });
  for (const field of ["x", "y", "zoom"]) {
    requireEditorFiniteNumber(viewport[field], joinEditorParsePath(path, field), {
      message: `Viewport ${field} must be a finite number.`
    });
  }
}
function assertGraphEditorDocumentShape(value, path) {
  const document = requireEditorRecord(value, path, { message: "Document must be an object." });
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
    assertGraphEditorNodeShape(
      node,
      joinEditorParsePath(joinEditorParsePath(path, "nodes"), index)
    );
  }
  for (const [index, edge] of graphDocument.edges.entries()) {
    assertGraphEditorEdgeShape(
      edge,
      joinEditorParsePath(joinEditorParsePath(path, "edges"), index)
    );
  }
}
function assertGraphEditorPatchShape(value, path) {
  const operations = requireEditorArray(value, path, { message: "Graph patch must be an array." });
  operations.forEach((operationValue, index) => {
    const operationPath = joinEditorParsePath(path, index);
    const operation = requireEditorRecord(operationValue, operationPath, {
      message: "Patch operation must be an object."
    });
    if (operation.op !== "add" && operation.op !== "remove" && operation.op !== "replace") {
      throwEditorParseIssue(
        joinEditorParsePath(operationPath, "op"),
        "Patch operation type is unsupported."
      );
    }
    if (!Array.isArray(operation.path) || operation.path.some(
      (segment) => typeof segment !== "string" && typeof segment !== "number" || typeof segment === "number" && !Number.isFinite(segment)
    )) {
      throwEditorParseIssue(
        joinEditorParsePath(operationPath, "path"),
        "Patch path must contain strings or numbers."
      );
    }
    if ((operation.op === "add" || operation.op === "replace") && !("value" in operation)) {
      throwEditorParseIssue(
        joinEditorParsePath(operationPath, "value"),
        "Patch operation value is required."
      );
    }
  });
}
function assertUnsupportedPayloadShape(payload, path) {
  if (payload.unsupported !== true) {
    throwEditorParseIssue(
      joinEditorParsePath(path, "unsupported"),
      "Unsupported operation marker must be true."
    );
  }
  if (payload.reason !== void 0) {
    requireEditorString(payload.reason, joinEditorParsePath(path, "reason"), {
      message: "Unsupported operation reason must be a string."
    });
  }
}
function assertGraphEditorWireTieChangeShape(value, path) {
  const change = requireEditorRecord(value, path, {
    message: "Wire tie change must be an object."
  });
  switch (change.type) {
    case "create": {
      const tiePath = joinEditorParsePath(path, "tie");
      const tie = requireEditorRecord(change.tie, tiePath, {
        message: "Wire tie must be an object."
      });
      requireEditorString(tie.id, joinEditorParsePath(tiePath, "id"), {
        nonEmpty: "trimmed",
        message: "Wire tie id must be a non-empty string."
      });
      requireEditorStringArray(tie.edgeIds, joinEditorParsePath(tiePath, "edgeIds"), {
        nonEmpty: "trimmed",
        message: "Wire tie edges must be an array of non-empty strings."
      });
      requireEditorFiniteNumber(tie.x, joinEditorParsePath(tiePath, "x"), {
        message: "Wire tie x must be a finite number."
      });
      requireEditorFiniteNumber(tie.y, joinEditorParsePath(tiePath, "y"), {
        message: "Wire tie y must be a finite number."
      });
      return;
    }
    case "extend":
      requireEditorString(change.tieId, joinEditorParsePath(path, "tieId"), {
        nonEmpty: "trimmed",
        message: "Wire tie id must be a non-empty string."
      });
      requireEditorStringArray(change.edgeIds, joinEditorParsePath(path, "edgeIds"), {
        nonEmpty: "trimmed",
        message: "Wire tie edges must be an array of non-empty strings."
      });
      return;
    case "move":
      requireEditorString(change.tieId, joinEditorParsePath(path, "tieId"), {
        nonEmpty: "trimmed",
        message: "Wire tie id must be a non-empty string."
      });
      requireEditorFiniteNumber(change.x, joinEditorParsePath(path, "x"), {
        message: "Wire tie x must be a finite number."
      });
      requireEditorFiniteNumber(change.y, joinEditorParsePath(path, "y"), {
        message: "Wire tie y must be a finite number."
      });
      return;
    case "remove":
      requireEditorStringArray(change.tieIds, joinEditorParsePath(path, "tieIds"), {
        nonEmpty: "trimmed",
        message: "Wire tie ids must be an array of non-empty strings."
      });
      return;
    case "untie":
      requireEditorStringArray(change.edgeIds, joinEditorParsePath(path, "edgeIds"), {
        nonEmpty: "trimmed",
        message: "Untied edges must be an array of non-empty strings."
      });
      return;
    default:
      throwEditorParseIssue(joinEditorParsePath(path, "type"), "Unsupported wire tie change type.");
  }
}
function assertGraphEditorAnnotationChangeShape(value, path) {
  const change = requireEditorRecord(value, path, { message: "Note change must be an object." });
  const requireNoteId = (id, idPath) => requireEditorString(id, idPath, {
    nonEmpty: "trimmed",
    message: "Note id must be a non-empty string."
  });
  const requireNumber = (number, key, basePath = path) => requireEditorFiniteNumber(number, joinEditorParsePath(basePath, key), {
    message: `Note ${key} must be a finite number.`
  });
  switch (change.type) {
    case "create": {
      const annotationPath = joinEditorParsePath(path, "annotation");
      const annotation = requireEditorRecord(change.annotation, annotationPath, {
        message: "Note must be an object."
      });
      requireNoteId(annotation.id, joinEditorParsePath(annotationPath, "id"));
      requireEditorString(annotation.text, joinEditorParsePath(annotationPath, "text"), {
        message: "Note text must be a string."
      });
      for (const key of ["x", "y", "width", "height"]) {
        requireNumber(annotation[key], key, annotationPath);
      }
      if (annotation.attachedTo !== void 0) {
        assertGraphEditorAnnotationTargetShape(
          annotation.attachedTo,
          joinEditorParsePath(annotationPath, "attachedTo")
        );
      }
      return;
    }
    case "edit":
      requireNoteId(change.annotationId, joinEditorParsePath(path, "annotationId"));
      requireEditorString(change.text, joinEditorParsePath(path, "text"), {
        message: "Note text must be a string."
      });
      return;
    case "move":
      requireNoteId(change.annotationId, joinEditorParsePath(path, "annotationId"));
      requireNumber(change.x, "x");
      requireNumber(change.y, "y");
      return;
    case "resize":
      requireNoteId(change.annotationId, joinEditorParsePath(path, "annotationId"));
      requirePositiveFiniteNumber(change.width, joinEditorParsePath(path, "width"), "Note width");
      requirePositiveFiniteNumber(
        change.height,
        joinEditorParsePath(path, "height"),
        "Note height"
      );
      return;
    case "attach":
      requireNoteId(change.annotationId, joinEditorParsePath(path, "annotationId"));
      if (change.target !== null) {
        assertGraphEditorAnnotationTargetShape(change.target, joinEditorParsePath(path, "target"));
      }
      return;
    case "remove":
      requireEditorStringArray(change.annotationIds, joinEditorParsePath(path, "annotationIds"), {
        nonEmpty: "trimmed",
        message: "Note ids must be an array of non-empty strings."
      });
      return;
    default:
      throwEditorParseIssue(joinEditorParsePath(path, "type"), "Unsupported note change type.");
  }
}
function assertGraphEditorAnnotationTargetShape(value, path) {
  const target = requireEditorRecord(value, path, {
    message: "Note target must be an object or null."
  });
  if (target.type !== "node" && target.type !== "group") {
    throwEditorParseIssue(
      joinEditorParsePath(path, "type"),
      "Note target type must be node or group."
    );
  }
  requireEditorString(target.id, joinEditorParsePath(path, "id"), {
    nonEmpty: "trimmed",
    message: "Note target id must be a non-empty string."
  });
}
function assertFinitePoint(value, path) {
  const point = requireEditorRecord(value, path, { message: "Node position must be an object." });
  requireEditorFiniteNumber(point.x, joinEditorParsePath(path, "x"), {
    message: "Node position x must be a finite number."
  });
  requireEditorFiniteNumber(point.y, joinEditorParsePath(path, "y"), {
    message: "Node position y must be a finite number."
  });
}
function requirePositiveFiniteNumber(value, path, label) {
  if (!Number.isFinite(value) || Number(value) <= 0) {
    throwEditorParseIssue(path, `${label} must be a positive finite number.`);
  }
}
function joinGraphDiagnosticPath(root, diagnosticPath) {
  return diagnosticPath === "$" ? root : `${root}${diagnosticPath.slice(1)}`;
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
