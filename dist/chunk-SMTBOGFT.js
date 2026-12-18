import {
  applyGraphEditorOperation
} from "./chunk-V524277T.js";
import {
  createGraphEditorMoveNodesOperation
} from "./chunk-M45UYEKB.js";
import {
  normalizeGraphEditorDocument
} from "./chunk-KK427TZT.js";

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
