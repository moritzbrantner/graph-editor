import {
  normalizeGraphEditorDocument
} from "./chunk-PLQ3AJCF.js";

// src/patches.ts
import {
  applyEditorPatch,
  diffEditorJson,
  invertEditorPatch,
  isEditorPatchEmpty
} from "@moenarch/editor-core/patches";
function diffGraphEditorDocuments(before, after, options = {}) {
  return diffEditorJson(before, after, options);
}
function applyGraphEditorDocumentPatch(document, patch, options = {}) {
  const nextDocument = applyEditorPatch(document, patch, {
    strict: options.strict ?? true
  });
  return options.normalize === false ? nextDocument : normalizeGraphEditorDocument(nextDocument, { mode: "repair" });
}

export {
  invertEditorPatch,
  isEditorPatchEmpty,
  diffGraphEditorDocuments,
  applyGraphEditorDocumentPatch
};
