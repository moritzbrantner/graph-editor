"use client";

import * as React from "react";

import {
  foldGraphEditorSelectionIntoCollapsedGroups,
  getGraphEditorCollapsedGroupIdsForNodes,
  getGraphEditorCollapsedGroupMembership,
  getGraphEditorGroupCollapseTargets,
  type GraphEditorSelectionState,
  normalizeGraphEditorSelection,
  setGraphEditorGroupsCollapsed,
} from "../../core";
import {
  createGraphEditorCollapseGroupsOperation,
  createGraphEditorCreateGroupOperation,
  createGraphEditorUngroupOperation,
} from "../../operations";
import type { GraphWorkbenchEditContext } from "./runtime-state";
import type { GraphWorkbenchProps } from "./types";

/** Grouping, collapsing (#162) and revealing nodes hidden in collapsed groups. */
export function useGraphWorkbenchGroupActions<TNodeData, TEdgeData, TPortType>({
  readLatest,
  dispatch,
  commitDocument,
  commitSelection,
  readOnly,
  createGroup,
}: Pick<GraphWorkbenchProps<TNodeData, TEdgeData, TPortType>, "createGroup"> &
  GraphWorkbenchEditContext<TNodeData, TEdgeData, TPortType> & {
    commitSelection: (selection: GraphEditorSelectionState) => void;
  }) {
  const groupSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    if (readOnly || selection.nodeIds.length < 1) {
      return;
    }

    if (createGroup) {
      const nextDocument = createGroup(document, selection.nodeIds);
      const previousGroupIds = new Set((document.groups ?? []).map((group) => group.id));
      const group = (nextDocument.groups ?? []).find(
        (candidate) => !previousGroupIds.has(candidate.id),
      );
      commitDocument(nextDocument, {
        selectionAfter: group
          ? {
              nodeIds: [],
              edgeIds: [],
              groupIds: [group.id],
              primary: { type: "group", id: group.id },
            }
          : selection,
      });
      return;
    }

    dispatch(
      createGraphEditorCreateGroupOperation(selection.nodeIds, { selectionBefore: selection }),
    );
  }, [commitDocument, createGroup, dispatch, readLatest, readOnly]);

  const ungroupSelection = React.useCallback(() => {
    const { selection } = readLatest();
    if (readOnly || !selection.groupIds?.length) {
      return;
    }

    dispatch(
      createGraphEditorUngroupOperation(selection.groupIds, {
        selectionBefore: selection,
        selectionAfter: { nodeIds: selection.nodeIds, edgeIds: selection.edgeIds },
      }),
    );
  }, [dispatch, readLatest, readOnly]);

  const setGroupsCollapsed = React.useCallback(
    (groupIds: readonly string[], collapsed: boolean) => {
      if (readOnly || groupIds.length === 0) {
        return;
      }
      const { document, selection } = readLatest();
      const nextDocument = setGraphEditorGroupsCollapsed(document, groupIds, collapsed);
      if (nextDocument === document) {
        return;
      }
      // Collapsing hides members: the selection keeps their groups instead (#162).
      const selectionAfter = collapsed
        ? foldGraphEditorSelectionIntoCollapsedGroups(
            selection,
            getGraphEditorCollapsedGroupMembership(nextDocument),
          )
        : selection;
      dispatch(
        createGraphEditorCollapseGroupsOperation(groupIds, collapsed, {
          selectionBefore: selection,
          selectionAfter,
        }),
      );
    },
    [dispatch, readLatest, readOnly],
  );

  const collapseSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    setGroupsCollapsed(getGraphEditorGroupCollapseTargets(document, selection, true), true);
  }, [readLatest, setGroupsCollapsed]);

  const expandSelection = React.useCallback(() => {
    const { document, selection } = readLatest();
    setGroupsCollapsed(getGraphEditorGroupCollapseTargets(document, selection, false), false);
  }, [readLatest, setGroupsCollapsed]);

  const revealNodes = React.useCallback(
    (nodeIds: readonly string[]) => {
      const { document, selection } = readLatest();
      const nodeSelection: GraphEditorSelectionState = {
        nodeIds: [...nodeIds],
        edgeIds: [],
        ...(nodeIds.length > 0 ? { primary: { type: "node", id: nodeIds.at(-1)! } } : {}),
      };
      const groupIds = getGraphEditorCollapsedGroupIdsForNodes(document, nodeIds);
      if (readOnly || groupIds.length === 0) {
        commitSelection(nodeSelection);
        return;
      }
      dispatch(
        createGraphEditorCollapseGroupsOperation(groupIds, false, {
          selectionBefore: selection,
          selectionAfter: normalizeGraphEditorSelection(document, nodeSelection),
        }),
      );
    },
    [commitSelection, dispatch, readLatest, readOnly],
  );

  return {
    collapseSelection,
    expandSelection,
    groupSelection,
    revealNodes,
    setGroupsCollapsed,
    ungroupSelection,
  };
}
