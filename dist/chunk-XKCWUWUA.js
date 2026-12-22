import {
  createGraphEditorPluginRegistry,
  resolveGraphEditorPluginRuntimeOptions
} from "./chunk-MJ455LDW.js";
import {
  normalizeGraphEditorDocument,
  normalizeGraphEditorSelection,
  validateGraphEditorDocument
} from "./chunk-6GQEM2D5.js";

// src/runtime/lifecycle.ts
import {
  applyEditorOperation,
  createEditorOperationRuntime,
  redoEditorOperationRuntime,
  replaceEditorOperationRuntimeCoreState as replaceEditorOperationRuntimeCoreState2,
  undoEditorOperationRuntime
} from "@moenarch/editor-core/operations";
import {
  markEditorRuntimeSaved,
  resetEditorRuntime,
  setEditorRuntimeSelection as setEditorRuntimeSelection2
} from "@moenarch/editor-core/runtime";

// src/runtime/state.ts
import { createStableEditorJsonEquals } from "@moenarch/editor-core/json";
import {
  replaceEditorOperationRuntimeCoreState
} from "@moenarch/editor-core/operations";
import { setEditorRuntimeSelection } from "@moenarch/editor-core/runtime";
var runtimeOptionsByState = /* @__PURE__ */ new WeakMap();
var graphEditorDocumentsEqual = createStableEditorJsonEquals();
var graphEditorSelectionsEqual = createStableEditorJsonEquals();
function resolveGraphEditorOperation(state, operation) {
  const before = state.document;
  const { validationOptions } = getGraphEditorRuntimeStateOptions(state);
  const selectionBefore = operation.selectionBefore ?? state.selection;
  let after;
  try {
    after = operation.apply(before, validationOptions);
  } catch {
    return {
      ...operation,
      apply: (document) => operation.apply(document, validationOptions),
      selectionBefore,
      selectionAfter: operation.selectionAfter ?? state.selection
    };
  }
  const canNormalizeSelection = canNormalizeGraphEditorSelection(after);
  const selectionAfter = canNormalizeSelection ? operation.getSelectionAfter?.(before, after) ?? operation.selectionAfter ?? state.selection : operation.selectionAfter ?? state.selection;
  const resolvedSelectionAfter = selectionAfter && canNormalizeSelection ? normalizeGraphEditorSelection(after, selectionAfter) : state.selection;
  const runtimeSelection = state.runtime.selection;
  return {
    ...operation,
    apply: (document) => document === before ? after : operation.apply(document, validationOptions),
    selectionBefore,
    selectionAfter: runtimeSelection && graphEditorSelectionsEqual(resolvedSelectionAfter, runtimeSelection) ? runtimeSelection : resolvedSelectionAfter
  };
}
function preflightGraphEditorOperation(document, operation, validationOptions) {
  let nextDocument;
  try {
    nextDocument = operation.apply(document);
  } catch (error) {
    return [{ path: "$", message: error instanceof Error ? error.message : String(error) }];
  }
  return validateGraphEditorDocument(nextDocument, validationOptions).map((diagnostic) => ({
    path: diagnostic.path,
    message: diagnostic.message,
    severity: "error"
  }));
}
function withGraphEditorRuntimeState(state, options) {
  const document = state.runtime.document;
  const runtimeSelection = state.runtime.selection ?? { nodeIds: [], edgeIds: [] };
  const selection = normalizeGraphEditorSelection(document, runtimeSelection);
  const coreState = graphEditorSelectionsEqual(selection, runtimeSelection) ? state : replaceEditorOperationRuntimeCoreState(
    state,
    setEditorRuntimeSelection(state.runtime, selection)
  );
  const diagnostics = validateGraphEditorDocument(document, options.validationOptions);
  const selectedDiagnostics = getGraphEditorSelectedDiagnostics(diagnostics, selection);
  const graphState = Object.assign(coreState, {
    document,
    selection,
    diagnostics,
    selectedDiagnostics
  });
  runtimeOptionsByState.set(graphState, options);
  return graphState;
}
function canNormalizeGraphEditorSelection(document) {
  if (typeof document !== "object" || document === null || Array.isArray(document)) {
    return false;
  }
  const record = document;
  return isGraphEditorEntityCollection(record.nodes) && isGraphEditorEntityCollection(record.edges) && (record.groups === void 0 || isGraphEditorEntityCollection(record.groups));
}
function isGraphEditorEntityCollection(value) {
  return Array.isArray(value) && value.every(
    (entity) => typeof entity === "object" && entity !== null && !Array.isArray(entity) && typeof entity.id === "string"
  );
}
function getGraphEditorSelectedDiagnostics(diagnostics, selection) {
  const nodeIds = new Set(selection.nodeIds);
  const edgeIds = new Set(selection.edgeIds);
  const groupIds = new Set(selection.groupIds ?? []);
  return diagnostics.filter(
    (diagnostic) => diagnostic.nodeId && nodeIds.has(diagnostic.nodeId) || diagnostic.sourceNodeId && nodeIds.has(diagnostic.sourceNodeId) || diagnostic.targetNodeId && nodeIds.has(diagnostic.targetNodeId) || diagnostic.edgeId && edgeIds.has(diagnostic.edgeId) || diagnostic.groupId && groupIds.has(diagnostic.groupId)
  );
}
function getGraphEditorRuntimeStateOptions(state) {
  return runtimeOptionsByState.get(state) ?? {};
}
function toRuntimeStateOptions(options) {
  return {
    connectionValidationOptions: options.connectionValidationOptions,
    disableHistory: options.disableHistory,
    historyLimit: options.historyLimit,
    initialSelection: options.initialSelection,
    operationHistoryLimit: options.operationHistoryLimit,
    plugins: options.plugins,
    validationOptions: options.validationOptions
  };
}

// src/runtime/lifecycle.ts
function createGraphEditorRuntime(options) {
  const normalizedDocument = normalizeGraphEditorDocument(options.initialDocument, {
    ...options.validationOptions ?? {},
    mode: "repair"
  });
  const runtimeOptions = toRuntimeStateOptions(options);
  const registry = createGraphEditorPluginRegistry(runtimeOptions.plugins ?? []);
  const preflight = (context) => [
    ...preflightGraphEditorOperation(
      context.document,
      context.operation,
      runtimeOptions.validationOptions
    ),
    ...runtimePluginOptions.preflight(context)
  ];
  const baseRuntimeOptions = {
    initialDocument: normalizedDocument,
    initialSelection: normalizeGraphEditorSelection(
      normalizedDocument,
      options.initialSelection ?? { nodeIds: [], edgeIds: [] }
    ),
    history: {
      limit: options.historyLimit,
      equals: graphEditorDocumentsEqual,
      normalize: (document) => normalizeGraphEditorDocument(document, {
        ...options.validationOptions ?? {},
        mode: "repair"
      })
    },
    operationHistoryLimit: options.disableHistory ? 0 : options.operationHistoryLimit,
    validate: (document) => validateGraphEditorDocument(document, options.validationOptions)
  };
  const runtimePluginOptions = resolveGraphEditorPluginRuntimeOptions(registry, baseRuntimeOptions);
  const operationRuntimeOptions = {
    ...runtimePluginOptions,
    operationHistoryLimit: options.disableHistory ? 0 : options.operationHistoryLimit,
    preflight
  };
  const state = createEditorOperationRuntime(operationRuntimeOptions);
  return withGraphEditorRuntimeState(state, runtimeOptions);
}
function applyGraphEditorOperation(state, operation, options = {}) {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  const resolvedOperation = resolveGraphEditorOperation(state, operation);
  const historyEnabled = !runtimeOptions.disableHistory && operation.metadata?.graphEditor?.history !== false;
  const nextState = applyEditorOperation(state, resolvedOperation, {
    ...options,
    recordHistory: historyEnabled
  });
  return withGraphEditorRuntimeState(nextState, runtimeOptions);
}
function undoGraphEditorRuntime(state) {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  return withGraphEditorRuntimeState(undoEditorOperationRuntime(state), runtimeOptions);
}
function redoGraphEditorRuntime(state) {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  return withGraphEditorRuntimeState(redoEditorOperationRuntime(state), runtimeOptions);
}
function resetGraphEditorRuntime(state, document, options = {}) {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  const normalizedDocument = normalizeGraphEditorDocument(document, {
    ...runtimeOptions.validationOptions ?? {},
    mode: "repair"
  });
  const runtime = resetEditorRuntime(state.runtime, normalizedDocument, {
    markSaved: options.markSaved,
    selection: normalizeGraphEditorSelection(
      normalizedDocument,
      options.selection ?? { nodeIds: [], edgeIds: [] }
    )
  });
  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState2(state, runtime, {
      clearIssues: true,
      clearOperationHistory: options.preserveOperationHistory !== true
    }),
    runtimeOptions
  );
}
function setGraphEditorRuntimeSelection(state, selection) {
  const normalized = selection ? normalizeGraphEditorSelection(state.document, selection) : { nodeIds: [], edgeIds: [] };
  const runtime = setEditorRuntimeSelection2(state.runtime, normalized);
  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState2(state, runtime),
    getGraphEditorRuntimeStateOptions(state)
  );
}
function markGraphEditorRuntimeSaved(state) {
  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState2(state, markEditorRuntimeSaved(state.runtime)),
    getGraphEditorRuntimeStateOptions(state)
  );
}
function replaceGraphEditorRuntimeCoreState(state, runtime, options = {}) {
  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState2(state, runtime, options),
    getGraphEditorRuntimeStateOptions(state)
  );
}

export {
  createGraphEditorRuntime,
  applyGraphEditorOperation,
  undoGraphEditorRuntime,
  redoGraphEditorRuntime,
  resetGraphEditorRuntime,
  setGraphEditorRuntimeSelection,
  markGraphEditorRuntimeSaved,
  replaceGraphEditorRuntimeCoreState
};
