import {
  applyGraphEditorOperation
} from "./chunk-F7COZDAA.js";
import {
  createGraphEditorMoveNodesOperation
} from "./chunk-ARCLFGGT.js";
import {
  normalizeGraphEditorDocument
} from "./chunk-LRCI3VCP.js";

// src/interaction.ts
function createGraphEditorInteractionSession(document) {
  const normalizedDocument = normalizeGraphEditorDocument(document);
  return {
    committedDocument: normalizedDocument,
    previewDocument: normalizedDocument,
    state: { kind: "idle" }
  };
}
function beginGraphEditorMoveInteraction(session, options) {
  return {
    committedDocument: session.committedDocument,
    previewDocument: session.committedDocument,
    state: {
      kind: "graph-moving-nodes",
      nodeIds: options.nodeIds,
      origin: options.origin
    }
  };
}
function previewGraphEditorMoveInteraction(session, positionsByNodeId) {
  return {
    ...session,
    previewDocument: createGraphEditorMoveNodesOperation(
      positionsByNodeId
    ).apply(session.committedDocument)
  };
}
function cancelGraphEditorInteraction(session) {
  return createGraphEditorInteractionSession(session.committedDocument);
}
function commitGraphEditorInteraction(session) {
  return createGraphEditorInteractionSession(session.previewDocument);
}
function commitGraphEditorInteractionOperation(runtime, operation) {
  return applyGraphEditorOperation(runtime, operation, { merge: true });
}

export {
  createGraphEditorInteractionSession,
  beginGraphEditorMoveInteraction,
  previewGraphEditorMoveInteraction,
  cancelGraphEditorInteraction,
  commitGraphEditorInteraction,
  commitGraphEditorInteractionOperation
};
