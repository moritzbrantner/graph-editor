import {
  applyGraphEditorDocumentPatch
} from "./chunk-RUNNTW45.js";
import {
  alignGraphEditorItems,
  graphEditorAlignModeLabels
} from "./chunk-KSTBUIJ4.js";
import {
  layoutGraphEditorDocument
} from "./chunk-MTWIMZN4.js";
import {
  addGraphEditorEdge,
  addGraphEditorNode,
  changeGraphEditorAnnotations,
  changeGraphEditorWireTies,
  createGraphEditorGroup,
  duplicateGraphEditorSelection,
  followGraphEditorAttachmentsToNodes,
  normalizeGraphEditorDocument,
  normalizeGraphEditorSelection,
  pasteGraphEditorClipboardPayload,
  removeGraphEditorEdge,
  removeGraphEditorSelection,
  setGraphEditorGroupsCollapsed,
  ungroupGraphEditorGroup,
  updateGraphEditorEdge,
  updateGraphEditorNode,
  validateGraphEditorConnection,
  validateGraphEditorDocument
} from "./chunk-6GQEM2D5.js";

// src/operations/align.ts
function createGraphEditorAlignOperation(mode, options = {}) {
  const { selectionBefore, selectionAfter, ...alignOptions } = options;
  const payload = {
    mode,
    nodeIds: [...alignOptions.nodeIds ?? []],
    ...alignOptions.groupIds?.length ? { groupIds: [...alignOptions.groupIds] } : {},
    ...alignOptions.pinnedNodeIds?.length ? { pinnedNodeIds: [...alignOptions.pinnedNodeIds] } : {},
    ...alignOptions.layoutOptions?.showPortColumnHeaders !== void 0 ? {
      layoutOptions: {
        showPortColumnHeaders: alignOptions.layoutOptions.showPortColumnHeaders
      }
    } : {}
  };
  return {
    id: "graph.align",
    label: graphEditorAlignModeLabels[mode],
    apply: (document) => {
      const { document: aligned, changedNodeIds } = alignGraphEditorItems(
        document,
        mode,
        alignOptions
      );
      if (changedNodeIds.length === 0) {
        return document;
      }
      return followGraphEditorAttachmentsToNodes(aligned, document.nodes, "rigid");
    },
    metadata: { graphEditor: { align: payload } },
    selectionBefore,
    selectionAfter
  };
}

// src/operations/annotation.ts
function getGraphEditorAnnotationOperationLabel(change) {
  switch (change.type) {
    case "create":
      return "Add note";
    case "edit":
      return "Edit note";
    case "move":
      return "Move note";
    case "resize":
      return "Resize note";
    case "attach":
      return change.target ? "Attach note" : "Detach note";
    case "remove":
      return change.annotationIds.length === 1 ? "Delete note" : "Delete notes";
  }
}
function createGraphEditorAnnotationOperation(change, options = {}) {
  return {
    id: "graph.annotation",
    label: getGraphEditorAnnotationOperationLabel(change),
    apply: (document, validationOptions) => changeGraphEditorAnnotations(document, change, validationOptions),
    metadata: { graphEditor: { annotationChange: change } },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}

// src/operations/clipboard.ts
function createGraphEditorDuplicateSelectionOperation(selection, options = {}) {
  let result = null;
  return {
    id: "graph.duplicate-selection",
    label: "Duplicate selection",
    apply: (document, validationOptions) => {
      result = duplicateGraphEditorSelection(document, selection, {
        validationOptions,
        ...options
      });
      return result.document;
    },
    selectionBefore: options.selectionBefore ?? selection,
    getSelectionAfter: () => selectionFromPasteResult(result)
  };
}
function createGraphEditorPasteOperation(payload, options = {}) {
  let result = null;
  return {
    id: "graph.paste",
    label: "Paste",
    apply: (document, validationOptions) => {
      result = pasteGraphEditorClipboardPayload(document, payload, {
        validationOptions,
        ...options
      });
      return result.document;
    },
    selectionBefore: options.selectionBefore,
    getSelectionAfter: () => selectionFromPasteResult(result)
  };
}
function selectionFromPasteResult(result) {
  if (!result) {
    return void 0;
  }
  return {
    nodeIds: result.nodeIds,
    edgeIds: result.edgeIds,
    ...result.groupIds?.length ? { groupIds: result.groupIds } : {},
    primary: result.nodeIds.length > 0 ? { type: "node", id: result.nodeIds.at(-1) } : result.edgeIds.length > 0 ? { type: "edge", id: result.edgeIds.at(-1) } : result.groupIds?.length ? { type: "group", id: result.groupIds.at(-1) } : void 0
  };
}

// src/operations/document.ts
function createGraphEditorCreateGroupOperation(nodeIds, options = {}) {
  return {
    id: "graph.create-group",
    label: "Group selection",
    apply: (document, validationOptions) => createGraphEditorGroup(document, { ...options, nodeIds }, validationOptions),
    selectionBefore: options.selectionBefore,
    getSelectionAfter: (before, after) => {
      if (options.selectionAfter) {
        return options.selectionAfter;
      }
      const previousGroupIds = new Set((before.groups ?? []).map((group2) => group2.id));
      const group = (after.groups ?? []).find((candidate) => !previousGroupIds.has(candidate.id));
      return group ? {
        nodeIds: group.nodeIds,
        edgeIds: [],
        groupIds: [group.id],
        primary: { type: "group", id: group.id }
      } : void 0;
    }
  };
}
function createGraphEditorUngroupOperation(groupIds, options = {}) {
  return {
    id: "graph.ungroup",
    label: "Ungroup selection",
    apply: (document, validationOptions) => groupIds.reduce(
      (currentDocument, groupId) => ungroupGraphEditorGroup(currentDocument, groupId, validationOptions),
      document
    ),
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorLayoutOperation(options = {}) {
  let layoutResult = null;
  return {
    id: "graph.layout",
    label: "Auto layout",
    apply: (document) => {
      layoutResult = layoutGraphEditorDocument(document, options);
      return followGraphEditorAttachmentsToNodes(layoutResult.document, document.nodes, "average");
    },
    metadata: {
      graphEditor: {
        get layoutResult() {
          return layoutResult ?? void 0;
        }
      }
    },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorUpdateViewportOperation(viewport, options = {}) {
  return {
    id: "graph.update-viewport",
    label: "Update viewport",
    apply: (document) => ({ ...document, viewport }),
    mergeKey: "graph.viewport",
    metadata: { graphEditor: { history: options.history ?? true } },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorPatchOperation(patch, options = {}) {
  return {
    id: "graph.patch",
    label: options.label ?? "Apply patch",
    apply: (document, validationOptions) => applyGraphEditorDocumentPatch(document, patch, {
      ...validationOptions,
      strict: options.strict ?? true
    }),
    metadata: {
      graphEditor: {
        patch
      }
    },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorReplaceDocumentOperation(document, options = {}) {
  return {
    id: "graph.replace-document",
    label: options.label ?? "Replace document",
    apply: (_document, validationOptions) => normalizeGraphEditorDocument(document, { ...validationOptions, mode: "repair" }),
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}

// src/operations/edge.ts
import { createUniqueEditorId } from "@moenarch/editor-core/entities";
function createGraphEditorAddEdgeOperation(options) {
  return {
    id: "graph.add-edge",
    label: "Add edge",
    apply: (document, validationOptions) => {
      const edge = "edge" in options ? options.edge : createGraphEditorEdgeFromConnection(document, options.connection, options);
      if (!edge || document.edges.some((candidate) => candidate.id === edge.id)) {
        return document;
      }
      const nextDocument = { ...document, edges: [...document.edges, edge] };
      if (validateGraphEditorDocument(nextDocument, validationOptions).length > 0) {
        return nextDocument;
      }
      return addGraphEditorEdge(document, edge, validationOptions);
    },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorUpdateEdgeOperation(edgeId, patch, options = {}) {
  return {
    id: "graph.update-edge",
    label: "Update edge",
    apply: (document, validationOptions) => updateGraphEditorEdge(document, edgeId, patch, validationOptions),
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorRemoveEdgeOperation(edgeId, options = {}) {
  return {
    id: "graph.remove-edge",
    label: "Remove edge",
    apply: (document, validationOptions) => removeGraphEditorEdge(document, edgeId, validationOptions),
    selectionBefore: options.selectionBefore,
    selectionAfter: { nodeIds: [], edgeIds: [] }
  };
}
function createGraphEditorEdgeFromConnection(document, connection, options) {
  const { ignoreEdgeId: _ignoreEdgeId, ...appendOptions } = options.validationOptions ?? {};
  const validity = validateGraphEditorConnection(document, connection, appendOptions);
  if (!validity.valid) {
    return null;
  }
  return options.createEdge?.(connection, { document, validity }) ?? {
    id: createGraphEditorEdgeId(document, connection),
    ...connection
  };
}
function createGraphEditorEdgeId(document, connection) {
  return createUniqueId(
    `${connection.sourceNodeId}:${connection.sourcePortId}->${connection.targetNodeId}:${connection.targetPortId}`,
    new Set(document.edges.map((edge) => edge.id))
  );
}
var createUniqueId = createUniqueEditorId;

// src/operations/group-collapse.ts
function createGraphEditorCollapseGroupsOperation(groupIds, collapsed, options = {}) {
  const plural = groupIds.length === 1 ? "group" : "groups";
  return {
    id: "graph.collapse-groups",
    label: `${collapsed ? "Collapse" : "Expand"} ${plural}`,
    apply: (document) => setGraphEditorGroupsCollapsed(document, groupIds, collapsed),
    metadata: { graphEditor: { collapseGroups: { groupIds: [...groupIds], collapsed } } },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}

// src/operations/node-selection.ts
function createGraphEditorSelectOperation(selection, selectionBefore) {
  return {
    id: "graph.select",
    label: "Select",
    apply: (document) => document,
    selectionBefore,
    getSelectionAfter: (_before, after) => normalizeGraphEditorSelection(after, selection)
  };
}
function createGraphEditorAddNodeOperation(options) {
  const node = "node" in options ? options.node : {
    ...options.template,
    id: options.id,
    x: options.position.x,
    y: options.position.y
  };
  const selectionAfter = options.selectionAfter ?? {
    edgeIds: [],
    nodeIds: [node.id],
    primary: { type: "node", id: node.id }
  };
  return {
    id: "graph.add-node",
    label: "Add node",
    apply: (document, validationOptions) => document.nodes.some((candidate) => candidate.id === node.id) ? document : addGraphEditorNode(document, node, validationOptions),
    selectionBefore: options.selectionBefore,
    selectionAfter
  };
}
function createGraphEditorUpdateNodeOperation(nodeId, patch, options = {}) {
  return {
    id: "graph.update-node",
    label: "Update node",
    apply: (document, validationOptions) => updateGraphEditorNode(document, nodeId, patch, validationOptions),
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorMoveNodesOperation(positionsByNodeId, options = {}) {
  const nodeIds = Object.keys(positionsByNodeId).sort();
  return {
    id: "graph.move-nodes",
    label: "Move nodes",
    apply: (document, validationOptions) => normalizeGraphEditorDocument(
      // Wire ties and attached notes (#218) follow the moved nodes, as they do for a drag.
      followGraphEditorAttachmentsToNodes(
        {
          ...document,
          nodes: document.nodes.map((node) => {
            const position = positionsByNodeId[node.id];
            return position ? { ...node, x: position.x, y: position.y } : node;
          })
        },
        document.nodes
      ),
      validationOptions
    ),
    mergeKey: options.merge === false ? void 0 : `graph.move-nodes:${nodeIds.join(",")}`,
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}
function createGraphEditorRemoveSelectionOperation(selection, options = {}) {
  return {
    id: "graph.remove-selection",
    label: "Delete selection",
    apply: (document, validationOptions) => removeGraphEditorSelection(document, selection, validationOptions),
    selectionBefore: options.selectionBefore ?? selection,
    selectionAfter: { nodeIds: [], edgeIds: [] }
  };
}

// src/operations/wire-tie.ts
var graphEditorWireTieOperationLabels = {
  create: "Tie connections",
  extend: "Add connections to wire tie",
  move: "Move wire tie",
  remove: "Remove wire tie",
  untie: "Untie connections"
};
function createGraphEditorWireTieOperation(change, options = {}) {
  return {
    id: "graph.wire-tie",
    label: graphEditorWireTieOperationLabels[change.type],
    apply: (document, validationOptions) => changeGraphEditorWireTies(document, change, validationOptions),
    metadata: { graphEditor: { wireTieChange: change } },
    selectionBefore: options.selectionBefore,
    selectionAfter: options.selectionAfter
  };
}

export {
  createGraphEditorAlignOperation,
  createGraphEditorAnnotationOperation,
  createGraphEditorDuplicateSelectionOperation,
  createGraphEditorPasteOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorUngroupOperation,
  createGraphEditorLayoutOperation,
  createGraphEditorUpdateViewportOperation,
  createGraphEditorPatchOperation,
  createGraphEditorReplaceDocumentOperation,
  createGraphEditorAddEdgeOperation,
  createGraphEditorUpdateEdgeOperation,
  createGraphEditorRemoveEdgeOperation,
  createGraphEditorCollapseGroupsOperation,
  createGraphEditorSelectOperation,
  createGraphEditorAddNodeOperation,
  createGraphEditorUpdateNodeOperation,
  createGraphEditorMoveNodesOperation,
  createGraphEditorRemoveSelectionOperation,
  createGraphEditorWireTieOperation
};
