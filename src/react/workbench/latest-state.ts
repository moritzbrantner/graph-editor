"use client";

import * as React from "react";

import {
  foldGraphEditorSelectionIntoCollapsedGroups,
  getGraphEditorCollapsedGroupMembership,
  normalizeGraphEditorSelection,
  type GraphEditorDocument,
  type GraphEditorSelectionState,
} from "../../core";
import { type GraphEditorRuntimeState } from "../../runtime";

/** The state a workbench action starts from. */
export type GraphWorkbenchLatestState<TNodeData, TEdgeData, TPortType> = {
  runtime: GraphEditorRuntimeState<TNodeData, TEdgeData, TPortType>;
  document: GraphEditorDocument<TNodeData, TEdgeData, TPortType>;
  /** Normalized, with members of collapsed groups folded into their groups (#162). */
  selection: GraphEditorSelectionState;
};

/**
 * The state workbench actions read and commit through (#208).
 *
 * `read()` returns the rendered state, or the runtime an earlier action proposed through
 * `propose()` since that render. Actions called back to back in one event (select, then move the
 * viewport or edit the document) therefore apply in call order and compose, instead of each
 * starting from the render it was created in and the later one overwriting the earlier.
 *
 * A proposal ends when the controller renders a new state, or once the current task's microtasks
 * run. The host stays authoritative: a change a controlled host rejects, or applies only later,
 * is not built upon by later events, which start from what the host renders.
 */
export function useGraphWorkbenchLatestState<TNodeData, TEdgeData, TPortType>(
  rendered: GraphWorkbenchLatestState<TNodeData, TEdgeData, TPortType>,
) {
  type State = GraphWorkbenchLatestState<TNodeData, TEdgeData, TPortType>;
  type Runtime = State["runtime"];

  // Written during render, so actions run from a child's layout effect see this render too.
  const renderedRef = React.useRef(rendered);
  renderedRef.current = rendered;
  const proposalRef = React.useRef<{ base: Runtime; state: State } | null>(null);

  const read = React.useCallback((): State => {
    const proposal = proposalRef.current;
    return proposal && proposal.base === renderedRef.current.runtime
      ? proposal.state
      : renderedRef.current;
  }, []);

  const propose = React.useCallback((runtime: Runtime) => {
    const document = runtime.document;
    const proposal = {
      base: renderedRef.current.runtime,
      state: {
        runtime,
        document,
        selection: foldGraphEditorSelectionIntoCollapsedGroups(
          normalizeGraphEditorSelection(document, runtime.selection),
          getGraphEditorCollapsedGroupMembership(document),
        ),
      },
    };
    proposalRef.current = proposal;
    queueGraphWorkbenchMicrotask(() => {
      if (proposalRef.current === proposal) {
        proposalRef.current = null;
      }
    });
  }, []);

  return { read, propose };
}

function queueGraphWorkbenchMicrotask(callback: () => void) {
  if (typeof queueMicrotask === "function") {
    queueMicrotask(callback);
    return;
  }
  void Promise.resolve().then(callback);
}
