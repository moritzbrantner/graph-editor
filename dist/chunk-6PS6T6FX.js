import {
  replaceGraphEditorRuntimeCoreState
} from "./chunk-F7COZDAA.js";
import {
  normalizeGraphEditorDocument
} from "./chunk-LRCI3VCP.js";

// src/persistence.ts
import {
  createLocalStorageEditorStorage
} from "@moenarch/editor-core/browser";
import {
  loadEditorRuntimePersistence,
  saveEditorRuntimePersistence
} from "@moenarch/editor-core/persistence";
function createGraphEditorLocalStorage(options) {
  return createLocalStorageEditorStorage({
    ...options,
    parse: options.parse ? (input) => normalizeGraphEditorDocument(options.parse(input)) : (input) => normalizeGraphEditorDocument(
      input
    ),
    serialize: options.serialize
  });
}
function createGraphEditorMemoryStorage(initialDocument) {
  let document = initialDocument ? normalizeGraphEditorDocument(initialDocument, { mode: "repair" }) : null;
  return {
    load: () => document,
    save(value) {
      document = normalizeGraphEditorDocument(value, { mode: "repair" });
    }
  };
}
async function loadGraphEditorRuntimePersistence(state, storage, options = {}) {
  const result = await loadEditorRuntimePersistence(state.runtime, storage, options);
  return {
    persistence: result.persistence,
    runtime: replaceGraphEditorRuntimeCoreState(state, result.runtime, {
      // Loading replaces the committed document snapshot, so old undo/redo entries no longer apply.
      clearOperationHistory: true
    })
  };
}
async function saveGraphEditorRuntimePersistence(state, storage, options = {}) {
  const result = await saveEditorRuntimePersistence(state.runtime, storage, options);
  return {
    persistence: result.persistence,
    revision: result.revision,
    runtime: replaceGraphEditorRuntimeCoreState(state, result.runtime),
    saved: result.saved
  };
}

export {
  createGraphEditorLocalStorage,
  createGraphEditorMemoryStorage,
  loadGraphEditorRuntimePersistence,
  saveGraphEditorRuntimePersistence
};
