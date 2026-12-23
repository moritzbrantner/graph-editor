"use client";

import * as React from "react";

import {
  foldGraphEditorSelectionIntoCollapsedGroups,
  getGraphEditorCollapsedGroupMembership,
  type GraphEditorDocument,
  type GraphEditorSelectionState,
  normalizeGraphEditorSelection,
} from "../../core";
import type { GraphEditorOperation } from "../../operations";
import {
  applyGraphEditorOperation,
  createGraphEditorRuntime,
  type GraphEditorRuntimeState,
  redoGraphEditorRuntime,
  resetGraphEditorRuntime,
  setGraphEditorRuntimeSelection,
  undoGraphEditorRuntime,
} from "../../runtime";
import {
  createGraphWorkbenchDocumentOperation,
  graphWorkbenchDocumentsEqual,
  normalizeGraphWorkbenchDocument,
} from "./document-helpers";
import { useGraphWorkbenchLatestState } from "./latest-state";
import type { GraphWorkbenchCommitOptions, GraphWorkbenchProps } from "./types";

const emptyDocument: GraphEditorDocument<any, any, any> = { nodes: [], edges: [] };

/** What a workbench action needs to read the current state and commit an edit. */
export type GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType> = Pick<
  ReturnType<typeof useGraphWorkbenchRuntimeState<TNodeData, TEdgeData, TPortType>>,
  "readLatest" | "dispatch" | "commitDocument"
> & { readOnly: boolean };

/**
 * The workbench's document, selection and history, whoever owns them: the internal runtime, a host
 * `document`, a host `runtime` or a host selection. Every change is committed through here, so it
 * reaches the internal runtime and the host callbacks in one order.
 */
export function useGraphWorkbenchRuntimeState<TNodeData, TEdgeData, TPortType>({
  document: controlledDocument,
  runtime: controlledRuntime,
  selectedNodeIds,
  selectedEdgeIds,
  selectedGroupIds,
  readOnly,
  disableHistory,
  initialSelection,
  historyLimit,
  operationHistoryLimit,
  maxHistory,
  onDocumentChange,
  onSelectionStateChange,
  onRuntimeChange,
  connectionValidationOptions,
  normalizeDocument,
}: Pick<
  GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>,
  | "document"
  | "runtime"
  | "selectedNodeIds"
  | "selectedEdgeIds"
  | "selectedGroupIds"
  | "readOnly"
  | "disableHistory"
  | "initialSelection"
  | "historyLimit"
  | "operationHistoryLimit"
  | "maxHistory"
  | "onDocumentChange"
  | "onSelectionStateChange"
  | "onRuntimeChange"
  | "connectionValidationOptions"
  | "normalizeDocument"
>) {
  const [internalRuntime, setInternalRuntime] = React.useState(() =>
    createGraphEditorRuntime<TNodeData, TEdgeData, TPortType>({
      initialDocument:
        controlledRuntime?.document ??
        (controlledDocument &&
          normalizeGraphWorkbenchDocument(controlledDocument, normalizeDocument)) ??
        (emptyDocument as GraphEditorDocument<TNodeData, TEdgeData, TPortType>),
      initialSelection,
      historyLimit: historyLimit ?? maxHistory,
      operationHistoryLimit,
      disableHistory,
      connectionValidationOptions,
    }),
  );
  const hostRuntimeState: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType> =
    controlledRuntime ?? internalRuntime;
  const document: GraphEditorDocument<TNodeData, TEdgeData, TPortType> = hostRuntimeState.document;
  const dragHistoryBaseRef = React.useRef<GraphEditorDocument<
    TNodeData,
    TEdgeData,
    TPortType
  > | null>(null);
  const externalSelectionProvided =
    selectedNodeIds !== undefined ||
    selectedEdgeIds !== undefined ||
    selectedGroupIds !== undefined;
  // Keyed by the ids, not the arrays: hosts usually pass fresh arrays on every render, and an
  // unchanged selection must not count as a new one.
  const externalSelectionKey = externalSelectionProvided
    ? JSON.stringify([selectedNodeIds ?? [], selectedEdgeIds ?? [], selectedGroupIds ?? []])
    : null;
  const externalSelection = React.useMemo<GraphEditorSelectionState | null>(() => {
    if (externalSelectionKey === null) {
      return null;
    }
    const [nodeIds, edgeIds, groupIds] = JSON.parse(externalSelectionKey) as string[][];
    return { nodeIds, edgeIds, ...(groupIds?.length ? { groupIds } : {}) };
  }, [externalSelectionKey]);
  // Members of a collapsed group are not drawn (#162): selecting one selects its group instead, so
  // no command acts on something invisible.
  const selection = React.useMemo(
    () =>
      foldGraphEditorSelectionIntoCollapsedGroups(
        normalizeGraphEditorSelection(document, externalSelection ?? hostRuntimeState.selection),
        getGraphEditorCollapsedGroupMembership(document),
      ),
    [document, externalSelection, hostRuntimeState.selection],
  );
  // A controlled selection is authoritative: edits, history and `controller.runtime` start from
  // the selection the host shows, not from the last selection the runtime recorded itself.
  const runtimeState = React.useMemo(
    () =>
      externalSelection && !graphWorkbenchSelectionIdsEqual(hostRuntimeState.selection, selection)
        ? setGraphEditorRuntimeSelection(hostRuntimeState, selection)
        : hostRuntimeState,
    [externalSelection, hostRuntimeState, selection],
  );

  // A `document` prop (without `runtime`) is controlled: edits are emitted through
  // `onDocumentChange` and stay only once the host passes them back. After every commit and every
  // new host document, the runtime converges on the host document: an edit the host did not take
  // (rejection) and a new host document both reset the runtime to it.
  const hostDocument = React.useMemo(
    () =>
      controlledRuntime || !controlledDocument
        ? null
        : normalizeGraphWorkbenchDocument(controlledDocument, normalizeDocument),
    [controlledDocument, controlledRuntime, normalizeDocument],
  );
  // The host document the runtime last converged on, and the runtime document that produced.
  const hostDocumentSyncRef = React.useRef<{
    source: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
    synced: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  } | null>(null);
  React.useEffect(() => {
    if (!hostDocument) {
      hostDocumentSyncRef.current = null;
      return;
    }
    const sync = hostDocumentSyncRef.current;
    if (sync?.source === hostDocument && sync.synced === internalRuntime.document) {
      return;
    }
    if (graphWorkbenchDocumentsEqual(internalRuntime.document, hostDocument)) {
      hostDocumentSyncRef.current = { source: hostDocument, synced: internalRuntime.document };
      return;
    }
    const nextRuntime = resetGraphEditorRuntime(internalRuntime, hostDocument, {
      selection: externalSelection ?? internalRuntime.selection,
    });
    // Recorded before the update, so a runtime that normalizes the host document differently does
    // not reset again on the next render.
    hostDocumentSyncRef.current = { source: hostDocument, synced: nextRuntime.document };
    setInternalRuntime(nextRuntime);
  }, [externalSelection, hostDocument, internalRuntime]);

  // Every action reads its starting state here and commits through it, so actions called back to
  // back in one event compose in call order (#208).
  const { read: readLatest, propose: proposeRuntime } = useGraphWorkbenchLatestState({
    runtime: runtimeState,
    document,
    selection,
  });

  const commitSelection = React.useCallback(
    (nextSelection: GraphEditorSelectionState) => {
      const { runtime } = readLatest();
      const normalized = normalizeGraphEditorSelection(runtime.document, nextSelection);
      const nextRuntime = setGraphEditorRuntimeSelection(runtime, normalized);
      proposeRuntime(nextRuntime);
      if (!externalSelectionProvided && !controlledRuntime) {
        setInternalRuntime(nextRuntime);
      }
      onRuntimeChange?.(nextRuntime);
      onSelectionStateChange?.(normalized);
    },
    [
      controlledRuntime,
      externalSelectionProvided,
      onRuntimeChange,
      onSelectionStateChange,
      proposeRuntime,
      readLatest,
    ],
  );

  const commitRuntime = React.useCallback(
    (nextRuntime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>) => {
      const { runtime: previousRuntime } = readLatest();
      proposeRuntime(nextRuntime);
      if (!controlledRuntime) {
        setInternalRuntime(nextRuntime);
      }
      onRuntimeChange?.(nextRuntime);
      if (nextRuntime.document !== previousRuntime.document) {
        onDocumentChange?.(nextRuntime.document);
      }
      if (nextRuntime.selection !== previousRuntime.selection) {
        onSelectionStateChange?.(nextRuntime.selection);
      }
    },
    [
      controlledRuntime,
      onDocumentChange,
      onRuntimeChange,
      onSelectionStateChange,
      proposeRuntime,
      readLatest,
    ],
  );

  const dispatch = React.useCallback(
    (
      operation: GraphEditorOperation<TNodeData, TEdgeData, TPortType>,
      options: { merge?: boolean } = {},
    ) => {
      commitRuntime(applyGraphEditorOperation(readLatest().runtime, operation, options));
    },
    [commitRuntime, readLatest],
  );

  const commitDocument = React.useCallback(
    (
      nextDocument: GraphEditorDocument<TNodeData, TEdgeData, TPortType>,
      options: GraphWorkbenchCommitOptions = {},
    ) => {
      const { runtime: runtimeState, document, selection } = readLatest();
      const normalizedDocument = normalizeGraphWorkbenchDocument(nextDocument, normalizeDocument);

      if (options.drag === "move") {
        dragHistoryBaseRef.current ??= document;
        const nextRuntime = applyGraphEditorOperation(
          runtimeState,
          createGraphWorkbenchDocumentOperation(
            normalizedDocument,
            options.selectionAfter ?? selection,
            false,
          ),
        );
        commitRuntime(nextRuntime);
        return;
      }

      // A recorded edit during a node drag ends it, such as a host splitting an Edge with the
      // node dropped on it (#200): the move and the edit become one undo step.
      if (
        options.drag === "end" ||
        (dragHistoryBaseRef.current && options.drag === undefined && options.history !== false)
      ) {
        const baseDocument = dragHistoryBaseRef.current;
        dragHistoryBaseRef.current = null;

        if (baseDocument && !graphWorkbenchDocumentsEqual(baseDocument, normalizedDocument)) {
          // Back to the drag's start without clearing history, so the drag becomes one undo step
          // on top of every earlier edit instead of wiping them.
          const baseRuntime = resetGraphEditorRuntime(runtimeState, baseDocument, {
            selection,
            preserveOperationHistory: true,
          });
          const nextRuntime = applyGraphEditorOperation(
            baseRuntime,
            createGraphWorkbenchDocumentOperation(
              normalizedDocument,
              options.selectionAfter ?? selection,
              options.history !== false,
            ),
          );
          commitRuntime(nextRuntime);
          return;
        }
        commitRuntime(runtimeState);
        return;
      }

      dispatch(
        createGraphWorkbenchDocumentOperation(
          normalizedDocument,
          options.selectionAfter ?? selection,
          options.history !== false,
        ),
      );
    },
    [commitRuntime, dispatch, normalizeDocument, readLatest],
  );

  const undo = React.useCallback(() => {
    const { runtime } = readLatest();
    if (readOnly || !runtime.canUndo) {
      return;
    }
    commitRuntime(undoGraphEditorRuntime(runtime));
  }, [commitRuntime, readLatest, readOnly]);

  const redo = React.useCallback(() => {
    const { runtime } = readLatest();
    if (readOnly || !runtime.canRedo) {
      return;
    }
    commitRuntime(redoGraphEditorRuntime(runtime));
  }, [commitRuntime, readLatest, readOnly]);

  return {
    commitDocument,
    commitSelection,
    dispatch,
    document,
    readLatest,
    redo,
    runtimeState,
    selection,
    undo,
  };
}

function graphWorkbenchSelectionIdsEqual(
  left: GraphEditorSelectionState,
  right: GraphEditorSelectionState,
) {
  const sameIds = (a: readonly string[] = [], b: readonly string[] = []) =>
    a.length === b.length && a.every((id, index) => id === b[index]);
  return (
    sameIds(left.nodeIds, right.nodeIds) &&
    sameIds(left.edgeIds, right.edgeIds) &&
    sameIds(left.groupIds, right.groupIds)
  );
}
