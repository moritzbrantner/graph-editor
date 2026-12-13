import {
  applyEditorOperation,
  createEditorOperationRuntime,
  redoEditorOperationRuntime,
  replaceEditorOperationRuntimeCoreState,
  undoEditorOperationRuntime,
  type ApplyEditorOperationOptions,
} from "@moenarch/editor-core/operations";
import {
  markEditorRuntimeSaved,
  resetEditorRuntime,
  setEditorRuntimeSelection,
  type EditorRuntimeState,
} from "@moenarch/editor-core/runtime";

import {
  normalizeGraphEditorDocument,
  normalizeGraphEditorSelection,
  validateGraphEditorDocument,
  type GraphEditorDocument,
  type GraphEditorSelectionState,
} from "../core";
import type { GraphEditorOperation } from "../operations";
import {
  createGraphEditorPluginRegistry,
  resolveGraphEditorPluginRuntimeOptions,
} from "../plugins";
import {
  getGraphEditorRuntimeStateOptions,
  graphEditorDocumentsEqual,
  preflightGraphEditorOperation,
  resolveGraphEditorOperation,
  toRuntimeStateOptions,
  withGraphEditorRuntimeState,
} from "./state";
import type { GraphEditorRuntimeOptions, GraphEditorRuntimeState } from "./types";

export function createGraphEditorRuntime<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  options: GraphEditorRuntimeOptions<TNodeData, TEdgeData, TPortType>,
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  const normalizedDocument = normalizeGraphEditorDocument(options.initialDocument, {
    ...(options.validationOptions ?? {}),
    mode: "repair",
  });
  const runtimeOptions = toRuntimeStateOptions(options);
  const registry = createGraphEditorPluginRegistry(runtimeOptions.plugins ?? []);
  const preflight = (
    context: Parameters<
      NonNullable<
        Parameters<
          typeof createEditorOperationRuntime<
            GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
            GraphEditorSelectionState
          >
        >[0]["preflight"]
      >
    >[0],
  ) => [
    ...preflightGraphEditorOperation(
      context.document,
      context.operation,
      runtimeOptions.validationOptions,
    ),
    ...runtimePluginOptions.preflight(context),
  ];
  const baseRuntimeOptions = {
    initialDocument: normalizedDocument,
    initialSelection: normalizeGraphEditorSelection(
      normalizedDocument,
      options.initialSelection ?? { nodeIds: [], edgeIds: [] },
    ),
    history: {
      limit: options.historyLimit,
      equals: graphEditorDocumentsEqual,
      normalize: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) =>
        normalizeGraphEditorDocument(document, {
          ...(options.validationOptions ?? {}),
          mode: "repair",
        }),
    },
    operationHistoryLimit: options.disableHistory ? 0 : options.operationHistoryLimit,
    validate: (document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>) =>
      validateGraphEditorDocument(document, options.validationOptions),
  };
  const runtimePluginOptions = resolveGraphEditorPluginRuntimeOptions(registry, baseRuntimeOptions);
  const operationRuntimeOptions = {
    ...runtimePluginOptions,
    operationHistoryLimit: options.disableHistory ? 0 : options.operationHistoryLimit,
    preflight,
  };
  const state = createEditorOperationRuntime<
    GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    GraphEditorSelectionState
  >(operationRuntimeOptions);

  return withGraphEditorRuntimeState(state, runtimeOptions);
}

export function applyGraphEditorOperation<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>,
  operation: GraphEditorOperation<TNodeData, TEdgeData, TPortType>,
  options: ApplyEditorOperationOptions = {},
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  const resolvedOperation = resolveGraphEditorOperation(state, operation);
  const historyEnabled =
    !runtimeOptions.disableHistory && operation.metadata?.graphEditor?.history !== false;
  const nextState = applyEditorOperation(state, resolvedOperation, {
    ...options,
    recordHistory: historyEnabled,
  });

  return withGraphEditorRuntimeState(nextState, runtimeOptions);
}

export function undoGraphEditorRuntime<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>,
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  return withGraphEditorRuntimeState(undoEditorOperationRuntime(state), runtimeOptions);
}

export function redoGraphEditorRuntime<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>,
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  return withGraphEditorRuntimeState(redoEditorOperationRuntime(state), runtimeOptions);
}

export function resetGraphEditorRuntime<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>,
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
  options: {
    selection?: GraphEditorSelectionState | null;
    markSaved?: boolean;
    /**
     * Keeps the undo/redo stacks instead of clearing them. For restoring the document a live
     * gesture started from (for example after unrecorded drag frames) so the gesture can then be
     * recorded as one operation on top of the existing history.
     */
    preserveOperationHistory?: boolean;
  } = {},
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  const runtimeOptions = getGraphEditorRuntimeStateOptions(state);
  const normalizedDocument = normalizeGraphEditorDocument(document, {
    ...(runtimeOptions.validationOptions ?? {}),
    mode: "repair",
  });
  const runtime = resetEditorRuntime(state.runtime, normalizedDocument, {
    markSaved: options.markSaved,
    selection: normalizeGraphEditorSelection(
      normalizedDocument,
      options.selection ?? { nodeIds: [], edgeIds: [] },
    ),
  });

  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState(state, runtime, {
      clearIssues: true,
      clearOperationHistory: options.preserveOperationHistory !== true,
    }),
    runtimeOptions,
  );
}

export function setGraphEditorRuntimeSelection<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>,
  selection: GraphEditorSelectionState | null,
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  const normalized = selection
    ? normalizeGraphEditorSelection(state.document, selection)
    : { nodeIds: [], edgeIds: [] };
  const runtime = setEditorRuntimeSelection(state.runtime, normalized);
  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState(state, runtime),
    getGraphEditorRuntimeStateOptions(state),
  );
}

export function markGraphEditorRuntimeSaved<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>,
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState(state, markEditorRuntimeSaved(state.runtime)),
    getGraphEditorRuntimeStateOptions(state),
  );
}

export function replaceGraphEditorRuntimeCoreState<
  TNodeData = Record<string, unknown>,
  TEdgeData = Record<string, unknown>,
  TPortType = unknown,
>(
  state: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>,
  runtime: EditorRuntimeState<
    GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
    GraphEditorSelectionState
  >,
  options: {
    clearIssues?: boolean;
    clearOperationHistory?: boolean;
  } = {},
): GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> {
  return withGraphEditorRuntimeState(
    replaceEditorOperationRuntimeCoreState(state, runtime, options),
    getGraphEditorRuntimeStateOptions(state),
  );
}
