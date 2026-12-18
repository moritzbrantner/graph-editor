import {
  readEditorOperationLog,
  serializeEditorOperationLog,
  type EditorOperationLogAdapter,
  type EditorOperationLogMigrations,
  type ReadEditorOperationLogOptions,
  type SerializedEditorOperation,
  type SerializedEditorOperationLog,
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
  throwEditorParseIssue,
  type EditorParseIssue,
} from "@moenarch/editor-core/serialization";

import {
  validateGraphEditorDocument,
  type GraphEditorDocument,
  type GraphEditorEdge,
  type GraphEditorNode,
  type GraphEditorSelectionState,
  type GraphEditorViewport,
  type GraphEditorAnnotationChange,
  type GraphEditorWireTieChange,
} from "./core";
import type { GraphEditorLayoutOptions } from "./layout";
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
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorRemoveEdgeOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorUngroupOperation,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorUpdateNodeOperation,
  createGraphEditorUpdateViewportOperation,
  createGraphEditorWireTieOperation,
  type GraphEditorAlignOperationPayload,
  type GraphEditorOperation,
} from "./operations";
import type { GraphEditorDocumentPatch } from "./patches";
import { graphEditorAlignModes } from "./spatial";

export const graphEditorOperationLogFormat = "@moritzbrantner/graph-editor/operations";
export const graphEditorOperationLogSchemaVersion = 1;

export type GraphEditorSerializedOperationPayload<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> =
  | { type: "graph.add-node"; node: GraphEditorNode<TNodeData, TPortType> }
  | {
      type: "graph.update-node";
      nodeId: string;
      patch: Partial<GraphEditorNode<TNodeData, TPortType>>;
    }
  | { type: "graph.move-nodes"; positionsByNodeId: Record<string, { x: number; y: number }> }
  | { type: "graph.remove-selection"; selection: GraphEditorSelectionState }
  | { type: "graph.add-edge"; edge: GraphEditorEdge<TEdgeData> }
  | { type: "graph.update-edge"; edgeId: string; patch: Partial<GraphEditorEdge<TEdgeData>> }
  | { type: "graph.remove-edge"; edgeId: string }
  | { type: "graph.create-group"; nodeIds: string[]; id?: string; label?: string }
  | { type: "graph.ungroup"; groupIds: string[] }
  | { type: "graph.collapse-groups"; groupIds: string[]; collapsed: boolean }
  | { type: "graph.layout"; options?: GraphEditorLayoutOptions<TNodeData> }
  | ({ type: "graph.align" } & GraphEditorAlignOperationPayload)
  | { type: "graph.update-viewport"; viewport: GraphEditorViewport }
  | {
      type: "graph.replace-document";
      document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    }
  | { type: "graph.patch"; patch: GraphEditorDocumentPatch }
  | { type: "graph.wire-tie"; change: GraphEditorWireTieChange }
  | { type: "graph.annotation"; change: GraphEditorAnnotationChange }
  | { type: "graph.duplicate-selection"; unsupported: true; reason?: string }
  | { type: "graph.paste"; unsupported: true; reason?: string };

const graphEditorOperationTypes = {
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
  "graph.paste": true,
} satisfies Record<GraphEditorSerializedOperationPayload["type"], true>;

type GraphEditorOperationPayloadValidator = (
  payload: Record<string, unknown>,
  path: string,
) => void;

const graphEditorOperationPayloadValidators = {
  "graph.add-node": (payload, path) => {
    assertGraphEditorNodeShape(payload.node, joinEditorParsePath(path, "node"));
  },
  "graph.update-node": (payload, path) => {
    requireEditorString(payload.nodeId, joinEditorParsePath(path, "nodeId"), {
      nonEmpty: "trimmed",
      message: "Node id must be a non-empty string.",
    });
    const patch = requireEditorRecord(payload.patch, joinEditorParsePath(path, "patch"), {
      message: "Node patch must be an object.",
    });
    assertGraphEditorNodePatchShape(patch, joinEditorParsePath(path, "patch"));
  },
  "graph.move-nodes": (payload, path) => {
    const positions = requireEditorRecord(
      payload.positionsByNodeId,
      joinEditorParsePath(path, "positionsByNodeId"),
      { message: "Node positions must be an object." },
    );
    for (const [nodeId, position] of Object.entries(positions)) {
      if (!nodeId.trim()) {
        throwEditorParseIssue(
          joinEditorParsePath(path, "positionsByNodeId"),
          "Node position id is required.",
        );
      }
      assertFinitePoint(
        position,
        joinEditorParsePath(joinEditorParsePath(path, "positionsByNodeId"), nodeId),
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
      message: "Edge id must be a non-empty string.",
    });
    const patch = requireEditorRecord(payload.patch, joinEditorParsePath(path, "patch"), {
      message: "Edge patch must be an object.",
    });
    assertGraphEditorEdgePatchShape(patch, joinEditorParsePath(path, "patch"));
  },
  "graph.remove-edge": (payload, path) => {
    requireEditorString(payload.edgeId, joinEditorParsePath(path, "edgeId"), {
      nonEmpty: "trimmed",
      message: "Edge id must be a non-empty string.",
    });
  },
  "graph.create-group": (payload, path) => {
    requireEditorStringArray(payload.nodeIds, joinEditorParsePath(path, "nodeIds"), {
      nonEmpty: "trimmed",
      message: "Group node ids must be an array of non-empty strings.",
    });
    if (payload.id !== undefined) {
      requireEditorString(payload.id, joinEditorParsePath(path, "id"), {
        nonEmpty: "trimmed",
        message: "Group id must be a non-empty string.",
      });
    }
    if (payload.label !== undefined) {
      requireEditorString(payload.label, joinEditorParsePath(path, "label"), {
        message: "Group label must be a string.",
      });
    }
  },
  "graph.ungroup": (payload, path) => {
    requireEditorStringArray(payload.groupIds, joinEditorParsePath(path, "groupIds"), {
      nonEmpty: "trimmed",
      message: "Group ids must be an array of non-empty strings.",
    });
  },
  "graph.collapse-groups": (payload, path) => {
    requireEditorStringArray(payload.groupIds, joinEditorParsePath(path, "groupIds"), {
      nonEmpty: "trimmed",
      message: "Group ids must be an array of non-empty strings.",
    });
    requireEditorBoolean(payload.collapsed, joinEditorParsePath(path, "collapsed"), {
      message: "Group collapse state must be a boolean.",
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
  },
} satisfies Record<
  GraphEditorSerializedOperationPayload["type"],
  GraphEditorOperationPayloadValidator
>;

export type GraphEditorSerializedOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = SerializedEditorOperation<
  GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>,
  GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>["type"],
  typeof graphEditorOperationLogSchemaVersion
>;

export type SerializedGraphEditorOperationLog<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = SerializedEditorOperationLog<
  GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>,
  typeof graphEditorOperationLogFormat,
  typeof graphEditorOperationLogSchemaVersion
>;

export type GraphEditorOperationLogMigrations<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
> = EditorOperationLogMigrations<GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>>;

export type SerializeGraphEditorOperationOptions = {
  id?: string;
  label?: string;
  origin?: GraphEditorSerializedOperation["origin"];
  mergeKey?: string;
  createdAt?: string | Date;
  metadata?: Record<string, unknown>;
};

export const graphEditorOperationLogAdapter: EditorOperationLogAdapter<GraphEditorSerializedOperation> =
  {
    format: graphEditorOperationLogFormat,
    schemaVersion: graphEditorOperationLogSchemaVersion,
    read(input, path = "") {
      const operation = requireEditorRecord(input, path, {
        message: "Graph operation must be an object.",
      });
      requireEditorString(operation.id, joinEditorParsePath(path, "id"), {
        nonEmpty: "trimmed",
        message: "Operation id is required.",
      });
      if (!isGraphEditorOperationType(operation.type)) {
        throwEditorParseIssue(
          joinEditorParsePath(path, "type"),
          "Graph operation type is unsupported.",
        );
      }
      const payload = operation.payload;
      if (!isEditorRecord(payload) || payload.type !== operation.type) {
        throwEditorParseIssue(
          joinEditorParsePath(path, "payload.type"),
          "Operation payload type must match operation type.",
        );
      }
      graphEditorOperationPayloadValidators[operation.type](
        payload,
        joinEditorParsePath(path, "payload"),
      );
      return operation as unknown as GraphEditorSerializedOperation;
    },
    validate(operation) {
      const issues: EditorParseIssue[] = [];
      if (operation.schemaVersion !== graphEditorOperationLogSchemaVersion) {
        issues.push({
          path: "schemaVersion",
          message: `Expected graph operation schema version ${graphEditorOperationLogSchemaVersion}.`,
        });
      }
      if (
        operation.payload.type === "graph.duplicate-selection" ||
        operation.payload.type === "graph.paste"
      ) {
        // These operations generate fresh ids at apply time; logs must store materialized patches.
        issues.push({
          path: "payload",
          message: `${operation.payload.type} cannot be replayed without materialized generated ids.`,
        });
      }
      return issues;
    },
  };

export function serializeGraphEditorOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  type: GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>["type"],
  payload: GraphEditorSerializedOperationPayload<TNodeData, TEdgeData, TPortType>,
  options: SerializeGraphEditorOperationOptions = {},
): GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType> {
  if (payload.type !== type) {
    throw new Error("Graph operation payload type must match operation type.");
  }
  if (type === "graph.duplicate-selection" || type === "graph.paste") {
    throw new Error(`${type} cannot be serialized without materialized generated ids.`);
  }

  const operation: GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType> = {
    id: options.id ?? type,
    payload,
    schemaVersion: graphEditorOperationLogSchemaVersion,
    type,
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
    operation.createdAt =
      options.createdAt instanceof Date ? options.createdAt.toISOString() : options.createdAt;
  }
  if (options.metadata) {
    operation.metadata = options.metadata;
  }
  return operation;
}

export function serializeGraphEditorOperationLog<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  operations: readonly GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>[],
  options: {
    exportedAt?: string | Date | false;
    metadata?: Record<string, unknown>;
  } = {},
): SerializedGraphEditorOperationLog<TNodeData, TEdgeData, TPortType> {
  return serializeEditorOperationLog(operations, {
    format: graphEditorOperationLogFormat,
    schemaVersion: graphEditorOperationLogSchemaVersion,
    ...options,
  }) as SerializedGraphEditorOperationLog<TNodeData, TEdgeData, TPortType>;
}

export function readGraphEditorOperationLog<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  input: unknown,
  options: ReadEditorOperationLogOptions<
    GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>
  > = {},
): readonly GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>[] {
  return readEditorOperationLog(
    input,
    graphEditorOperationLogAdapter as EditorOperationLogAdapter<
      GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>
    >,
    options,
  );
}

export function graphEditorOperationFromSerializedOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  operation: GraphEditorSerializedOperation<TNodeData, TEdgeData, TPortType>,
): GraphEditorOperation<TNodeData, TEdgeData, TPortType> {
  const payload = operation.payload;
  const common = {
    label: operation.label,
    mergeKey: operation.mergeKey,
    metadata: operation.metadata,
    origin: operation.origin,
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
          label: payload.label,
        }),
        ...common,
      };
    case "graph.ungroup":
      return { ...createGraphEditorUngroupOperation(payload.groupIds), ...common };
    case "graph.collapse-groups":
      return {
        ...createGraphEditorCollapseGroupsOperation(payload.groupIds, payload.collapsed),
        ...common,
      };
    case "graph.layout":
      return { ...createGraphEditorLayoutOperation(payload.options), ...common };
    case "graph.align":
      return {
        ...createGraphEditorAlignOperation(payload.mode, {
          nodeIds: payload.nodeIds,
          groupIds: payload.groupIds,
          pinnedNodeIds: payload.pinnedNodeIds,
          layoutOptions: payload.layoutOptions,
        }),
        ...common,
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

function isGraphEditorOperationType(
  value: unknown,
): value is GraphEditorSerializedOperationPayload["type"] {
  return typeof value === "string" && Object.hasOwn(graphEditorOperationTypes, value);
}

function assertGraphEditorNodeShape(value: unknown, path: string) {
  const node = requireEditorRecord(value, path, { message: "Node must be an object." });
  requireEditorString(node.id, joinEditorParsePath(path, "id"), {
    nonEmpty: "trimmed",
    message: "Node id must be a non-empty string.",
  });
  requireEditorString(node.label, joinEditorParsePath(path, "label"), {
    message: "Node label must be a string.",
  });
  requireEditorFiniteNumber(node.x, joinEditorParsePath(path, "x"), {
    message: "Node x must be a finite number.",
  });
  requireEditorFiniteNumber(node.y, joinEditorParsePath(path, "y"), {
    message: "Node y must be a finite number.",
  });
  if (node.inputs !== undefined) {
    assertGraphEditorPortArrayShape(node.inputs, joinEditorParsePath(path, "inputs"));
  }
  if (node.outputs !== undefined) {
    assertGraphEditorPortArrayShape(node.outputs, joinEditorParsePath(path, "outputs"));
  }
}

function assertGraphEditorNodePatchShape(patch: Record<string, unknown>, path: string) {
  if (patch.label !== undefined) {
    requireEditorString(patch.label, joinEditorParsePath(path, "label"), {
      message: "Node label must be a string.",
    });
  }
  if (patch.x !== undefined) {
    requireEditorFiniteNumber(patch.x, joinEditorParsePath(path, "x"), {
      message: "Node x must be a finite number.",
    });
  }
  if (patch.y !== undefined) {
    requireEditorFiniteNumber(patch.y, joinEditorParsePath(path, "y"), {
      message: "Node y must be a finite number.",
    });
  }
  if (patch.inputs !== undefined) {
    assertGraphEditorPortArrayShape(patch.inputs, joinEditorParsePath(path, "inputs"));
  }
  if (patch.outputs !== undefined) {
    assertGraphEditorPortArrayShape(patch.outputs, joinEditorParsePath(path, "outputs"));
  }
}

function assertGraphEditorPortArrayShape(value: unknown, path: string) {
  const ports = requireEditorArray(value, path, { message: "Node ports must be an array." });
  const canonicalPortIds = new Set<string>();
  ports.forEach((portValue, index) => {
    const portPath = joinEditorParsePath(path, index);
    const port = requireEditorRecord(portValue, portPath, { message: "Port must be an object." });
    const portIdPath = joinEditorParsePath(portPath, "id");
    const canonicalPortId = requireEditorString(port.id, portIdPath, {
      nonEmpty: "trimmed",
      message: "Port id must be a non-empty string.",
    }).trim();
    if (canonicalPortIds.has(canonicalPortId)) {
      throwEditorParseIssue(portIdPath, `Duplicate port id: ${canonicalPortId}.`);
    }
    canonicalPortIds.add(canonicalPortId);
    requireEditorString(port.label, joinEditorParsePath(portPath, "label"), {
      message: "Port label must be a string.",
    });
  });
}

function assertGraphEditorEdgeShape(value: unknown, path: string) {
  const edge = requireEditorRecord(value, path, { message: "Edge must be an object." });
  requireEditorString(edge.id, joinEditorParsePath(path, "id"), {
    nonEmpty: "trimmed",
    message: "Edge id must be a non-empty string.",
  });
  for (const field of ["sourceNodeId", "sourcePortId", "targetNodeId", "targetPortId"] as const) {
    requireEditorString(edge[field], joinEditorParsePath(path, field), {
      nonEmpty: "trimmed",
      message: `Edge ${field} must be a non-empty string.`,
    });
  }
}

function assertGraphEditorEdgePatchShape(patch: Record<string, unknown>, path: string) {
  for (const field of ["sourceNodeId", "sourcePortId", "targetNodeId", "targetPortId"] as const) {
    if (patch[field] !== undefined) {
      requireEditorString(patch[field], joinEditorParsePath(path, field), {
        nonEmpty: "trimmed",
        message: `Edge ${field} must be a non-empty string.`,
      });
    }
  }
}

function assertGraphEditorSelectionShape(value: unknown, path: string) {
  const selection = requireEditorRecord(value, path, { message: "Selection must be an object." });
  requireEditorStringArray(selection.nodeIds, joinEditorParsePath(path, "nodeIds"), {
    nonEmpty: "trimmed",
    message: "Selection node ids must be an array of non-empty strings.",
  });
  requireEditorStringArray(selection.edgeIds, joinEditorParsePath(path, "edgeIds"), {
    nonEmpty: "trimmed",
    message: "Selection edge ids must be an array of non-empty strings.",
  });
  if (selection.groupIds !== undefined) {
    requireEditorStringArray(selection.groupIds, joinEditorParsePath(path, "groupIds"), {
      nonEmpty: "trimmed",
      message: "Selection group ids must be an array of non-empty strings.",
    });
  }
  if (selection.primary !== undefined) {
    const primary = requireEditorRecord(selection.primary, joinEditorParsePath(path, "primary"), {
      message: "Primary selection must be an object.",
    });
    if (primary.type !== "node" && primary.type !== "edge" && primary.type !== "group") {
      throwEditorParseIssue(
        joinEditorParsePath(joinEditorParsePath(path, "primary"), "type"),
        "Primary selection type is unsupported.",
      );
    }
    requireEditorString(
      primary.id,
      joinEditorParsePath(joinEditorParsePath(path, "primary"), "id"),
      {
        nonEmpty: "trimmed",
        message: "Primary selection id must be a non-empty string.",
      },
    );
  }
}

function assertGraphEditorLayoutOptionsShape(value: unknown, path: string) {
  if (value === undefined) {
    return;
  }
  const options = requireEditorRecord(value, path, {
    message: "Layout options must be an object.",
  });
  if (options.nodeIds !== undefined) {
    requireEditorStringArray(options.nodeIds, joinEditorParsePath(path, "nodeIds"), {
      nonEmpty: "trimmed",
      message: "Layout node ids must be an array of non-empty strings.",
    });
  }
  if (options.pinnedNodeIds !== undefined) {
    requireEditorStringArray(options.pinnedNodeIds, joinEditorParsePath(path, "pinnedNodeIds"), {
      nonEmpty: "trimmed",
      message: "Layout pinned node ids must be an array of non-empty strings.",
    });
  }
  if (options.groups !== undefined && options.groups !== "cluster" && options.groups !== "ignore") {
    throwEditorParseIssue(joinEditorParsePath(path, "groups"), "Layout group mode is unsupported.");
  }
  if (options.avoidOverlaps !== undefined) {
    requireEditorBoolean(options.avoidOverlaps, joinEditorParsePath(path, "avoidOverlaps"), {
      message: "Layout avoidOverlaps must be a boolean.",
    });
  }
  if (
    options.direction !== undefined &&
    options.direction !== "right" &&
    options.direction !== "down"
  ) {
    throwEditorParseIssue(
      joinEditorParsePath(path, "direction"),
      "Layout direction is unsupported.",
    );
  }
  for (const field of [
    "rankSeparation",
    "nodeSeparation",
    "edgeSeparation",
    "marginX",
    "marginY",
  ] as const) {
    if (options[field] !== undefined) {
      requireEditorFiniteNumber(options[field], joinEditorParsePath(path, field), {
        message: `Layout ${field} must be a finite number.`,
      });
    }
  }
  for (const field of ["nodeWidth", "nodeHeight"] as const) {
    if (options[field] !== undefined) {
      requirePositiveFiniteNumber(
        options[field],
        joinEditorParsePath(path, field),
        `Layout ${field}`,
      );
    }
  }
}

function assertGraphEditorAlignPayloadShape(payload: Record<string, unknown>, path: string) {
  if (
    typeof payload.mode !== "string" ||
    !(graphEditorAlignModes as readonly string[]).includes(payload.mode)
  ) {
    throwEditorParseIssue(joinEditorParsePath(path, "mode"), "Align mode is unsupported.");
  }
  requireEditorStringArray(payload.nodeIds, joinEditorParsePath(path, "nodeIds"), {
    nonEmpty: "trimmed",
    message: "Align node ids must be an array of non-empty strings.",
  });
  for (const field of ["groupIds", "pinnedNodeIds"] as const) {
    if (payload[field] !== undefined) {
      requireEditorStringArray(payload[field], joinEditorParsePath(path, field), {
        nonEmpty: "trimmed",
        message: `Align ${field} must be an array of non-empty strings.`,
      });
    }
  }
  if (payload.layoutOptions !== undefined) {
    const layoutOptions = requireEditorRecord(
      payload.layoutOptions,
      joinEditorParsePath(path, "layoutOptions"),
      { message: "Align layout options must be an object." },
    );
    if (layoutOptions.showPortColumnHeaders !== undefined) {
      requireEditorBoolean(
        layoutOptions.showPortColumnHeaders,
        joinEditorParsePath(joinEditorParsePath(path, "layoutOptions"), "showPortColumnHeaders"),
        { message: "Align showPortColumnHeaders must be a boolean." },
      );
    }
  }
}

function assertGraphEditorViewportShape(value: unknown, path: string) {
  const viewport = requireEditorRecord(value, path, { message: "Viewport must be an object." });
  for (const field of ["x", "y", "zoom"] as const) {
    requireEditorFiniteNumber(viewport[field], joinEditorParsePath(path, field), {
      message: `Viewport ${field} must be a finite number.`,
    });
  }
}

function assertGraphEditorDocumentShape(value: unknown, path: string) {
  const document = requireEditorRecord(value, path, { message: "Document must be an object." });
  const diagnostics = validateGraphEditorDocument(document, {
    allowCycles: true,
    allowMissingDeclaredPorts: true,
    allowSelfEdges: true,
  });
  if (diagnostics.length > 0) {
    throw new EditorJsonParseError(
      diagnostics.map((diagnostic) => ({
        path: joinGraphDiagnosticPath(path, diagnostic.path),
        message: diagnostic.message,
      })),
    );
  }
  const graphDocument = document as unknown as GraphEditorDocument;
  for (const [index, node] of graphDocument.nodes.entries()) {
    assertGraphEditorNodeShape(
      node,
      joinEditorParsePath(joinEditorParsePath(path, "nodes"), index),
    );
  }
  for (const [index, edge] of graphDocument.edges.entries()) {
    assertGraphEditorEdgeShape(
      edge,
      joinEditorParsePath(joinEditorParsePath(path, "edges"), index),
    );
  }
}

function assertGraphEditorPatchShape(value: unknown, path: string) {
  const operations = requireEditorArray(value, path, { message: "Graph patch must be an array." });
  operations.forEach((operationValue, index) => {
    const operationPath = joinEditorParsePath(path, index);
    const operation = requireEditorRecord(operationValue, operationPath, {
      message: "Patch operation must be an object.",
    });
    if (operation.op !== "add" && operation.op !== "remove" && operation.op !== "replace") {
      throwEditorParseIssue(
        joinEditorParsePath(operationPath, "op"),
        "Patch operation type is unsupported.",
      );
    }
    if (
      !Array.isArray(operation.path) ||
      operation.path.some(
        (segment) =>
          (typeof segment !== "string" && typeof segment !== "number") ||
          (typeof segment === "number" && !Number.isFinite(segment)),
      )
    ) {
      throwEditorParseIssue(
        joinEditorParsePath(operationPath, "path"),
        "Patch path must contain strings or numbers.",
      );
    }
    if ((operation.op === "add" || operation.op === "replace") && !("value" in operation)) {
      throwEditorParseIssue(
        joinEditorParsePath(operationPath, "value"),
        "Patch operation value is required.",
      );
    }
  });
}

function assertUnsupportedPayloadShape(payload: Record<string, unknown>, path: string) {
  if (payload.unsupported !== true) {
    throwEditorParseIssue(
      joinEditorParsePath(path, "unsupported"),
      "Unsupported operation marker must be true.",
    );
  }
  if (payload.reason !== undefined) {
    requireEditorString(payload.reason, joinEditorParsePath(path, "reason"), {
      message: "Unsupported operation reason must be a string.",
    });
  }
}

function assertGraphEditorWireTieChangeShape(value: unknown, path: string) {
  const change = requireEditorRecord(value, path, {
    message: "Wire tie change must be an object.",
  });
  switch (change.type) {
    case "create": {
      const tiePath = joinEditorParsePath(path, "tie");
      const tie = requireEditorRecord(change.tie, tiePath, {
        message: "Wire tie must be an object.",
      });
      requireEditorString(tie.id, joinEditorParsePath(tiePath, "id"), {
        nonEmpty: "trimmed",
        message: "Wire tie id must be a non-empty string.",
      });
      requireEditorStringArray(tie.edgeIds, joinEditorParsePath(tiePath, "edgeIds"), {
        nonEmpty: "trimmed",
        message: "Wire tie edges must be an array of non-empty strings.",
      });
      requireEditorFiniteNumber(tie.x, joinEditorParsePath(tiePath, "x"), {
        message: "Wire tie x must be a finite number.",
      });
      requireEditorFiniteNumber(tie.y, joinEditorParsePath(tiePath, "y"), {
        message: "Wire tie y must be a finite number.",
      });
      return;
    }
    case "extend":
      requireEditorString(change.tieId, joinEditorParsePath(path, "tieId"), {
        nonEmpty: "trimmed",
        message: "Wire tie id must be a non-empty string.",
      });
      requireEditorStringArray(change.edgeIds, joinEditorParsePath(path, "edgeIds"), {
        nonEmpty: "trimmed",
        message: "Wire tie edges must be an array of non-empty strings.",
      });
      return;
    case "move":
      requireEditorString(change.tieId, joinEditorParsePath(path, "tieId"), {
        nonEmpty: "trimmed",
        message: "Wire tie id must be a non-empty string.",
      });
      requireEditorFiniteNumber(change.x, joinEditorParsePath(path, "x"), {
        message: "Wire tie x must be a finite number.",
      });
      requireEditorFiniteNumber(change.y, joinEditorParsePath(path, "y"), {
        message: "Wire tie y must be a finite number.",
      });
      return;
    case "remove":
      requireEditorStringArray(change.tieIds, joinEditorParsePath(path, "tieIds"), {
        nonEmpty: "trimmed",
        message: "Wire tie ids must be an array of non-empty strings.",
      });
      return;
    case "untie":
      requireEditorStringArray(change.edgeIds, joinEditorParsePath(path, "edgeIds"), {
        nonEmpty: "trimmed",
        message: "Untied edges must be an array of non-empty strings.",
      });
      return;
    default:
      throwEditorParseIssue(joinEditorParsePath(path, "type"), "Unsupported wire tie change type.");
  }
}

function assertGraphEditorAnnotationChangeShape(value: unknown, path: string) {
  const change = requireEditorRecord(value, path, { message: "Note change must be an object." });
  const requireNoteId = (id: unknown, idPath: string) =>
    requireEditorString(id, idPath, {
      nonEmpty: "trimmed",
      message: "Note id must be a non-empty string.",
    });
  const requireNumber = (number: unknown, key: string, basePath = path) =>
    requireEditorFiniteNumber(number, joinEditorParsePath(basePath, key), {
      message: `Note ${key} must be a finite number.`,
    });
  switch (change.type) {
    case "create": {
      const annotationPath = joinEditorParsePath(path, "annotation");
      const annotation = requireEditorRecord(change.annotation, annotationPath, {
        message: "Note must be an object.",
      });
      requireNoteId(annotation.id, joinEditorParsePath(annotationPath, "id"));
      requireEditorString(annotation.text, joinEditorParsePath(annotationPath, "text"), {
        message: "Note text must be a string.",
      });
      for (const key of ["x", "y", "width", "height"]) {
        requireNumber(annotation[key], key, annotationPath);
      }
      if (annotation.attachedTo !== undefined) {
        assertGraphEditorAnnotationTargetShape(
          annotation.attachedTo,
          joinEditorParsePath(annotationPath, "attachedTo"),
        );
      }
      return;
    }
    case "edit":
      requireNoteId(change.annotationId, joinEditorParsePath(path, "annotationId"));
      requireEditorString(change.text, joinEditorParsePath(path, "text"), {
        message: "Note text must be a string.",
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
        "Note height",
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
        message: "Note ids must be an array of non-empty strings.",
      });
      return;
    default:
      throwEditorParseIssue(joinEditorParsePath(path, "type"), "Unsupported note change type.");
  }
}

function assertGraphEditorAnnotationTargetShape(value: unknown, path: string) {
  const target = requireEditorRecord(value, path, {
    message: "Note target must be an object or null.",
  });
  if (target.type !== "node" && target.type !== "group") {
    throwEditorParseIssue(
      joinEditorParsePath(path, "type"),
      "Note target type must be node or group.",
    );
  }
  requireEditorString(target.id, joinEditorParsePath(path, "id"), {
    nonEmpty: "trimmed",
    message: "Note target id must be a non-empty string.",
  });
}

function assertFinitePoint(value: unknown, path: string) {
  const point = requireEditorRecord(value, path, { message: "Node position must be an object." });
  requireEditorFiniteNumber(point.x, joinEditorParsePath(path, "x"), {
    message: "Node position x must be a finite number.",
  });
  requireEditorFiniteNumber(point.y, joinEditorParsePath(path, "y"), {
    message: "Node position y must be a finite number.",
  });
}

function requirePositiveFiniteNumber(value: unknown, path: string, label: string) {
  if (!Number.isFinite(value) || Number(value) <= 0) {
    throwEditorParseIssue(path, `${label} must be a positive finite number.`);
  }
}

function joinGraphDiagnosticPath(root: string, diagnosticPath: string) {
  return diagnosticPath === "$" ? root : `${root}${diagnosticPath.slice(1)}`;
}
