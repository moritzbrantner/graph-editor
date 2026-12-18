import {
  graphEditorDocumentAdapter
} from "./chunk-KK427TZT.js";

// src/serialization.ts
import {
  parseEditorDocumentJson,
  readEditorDocument,
  serializeEditorDocument
} from "@moenarch/editor-core/serialization";
function getTypedGraphEditorDocumentAdapter() {
  return graphEditorDocumentAdapter;
}
function serializeGraphEditorDocument(document, options = {}) {
  return serializeEditorDocument(
    document,
    getTypedGraphEditorDocumentAdapter(),
    options
  );
}
function readSerializedGraphEditorDocument(input, options = {}) {
  return readEditorDocument(
    input,
    getTypedGraphEditorDocumentAdapter(),
    options
  );
}
function parseGraphEditorDocumentJson(text, options = {}) {
  return parseEditorDocumentJson(
    text,
    getTypedGraphEditorDocumentAdapter(),
    options
  );
}

export {
  serializeGraphEditorDocument,
  readSerializedGraphEditorDocument,
  parseGraphEditorDocumentJson
};
