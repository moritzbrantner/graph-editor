"use client";

import * as React from "react";

import {
  createGraphEditorNodeSearch,
  getGraphEditorAnnotationBounds,
  type GraphEditorAnnotation,
  type GraphEditorBounds,
  type GraphEditorNodeSearchResult,
  type GraphEditorNodeSearchResults,
} from "../../../core";
import { isGraphCanvasAnnotationHidden } from "../annotations";
import { resolveGraphCanvasNodeFinder } from "../node-finder";
import type { GraphCanvasGroup, GraphCanvasProps } from "../types";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";
import type { GraphCanvasViewportCommands } from "./useGraphCanvasViewportCommands";

const noNodeSearchResults: GraphEditorNodeSearchResults = { results: [], total: 0, candidates: 0 };

/** The node finder (#161): its open state, the search, and bringing a chosen result into focus. */
export function useGraphCanvasNodeFinder({
  runtime: { interaction, viewportRef, surfaceRef, workRef },
  nodes,
  groups,
  readOnly,
  nodeFinder,
  nodeFinderOpen,
  onNodeFinderOpenChange,
  onGroupCollapsedChange,
  committedAnnotations,
  nodeScene: {
    collapseMembership,
    collapseProjection,
    hiddenNodeIdSet,
    hostHiddenNodeIdSet,
    nodeBounds,
  },
  commitSelectionState,
  bringBoundsIntoView,
  setFocusedAnnotationId,
}: Pick<
  GraphCanvasProps,
  | "nodes"
  | "readOnly"
  | "nodeFinder"
  | "nodeFinderOpen"
  | "onNodeFinderOpenChange"
  | "onGroupCollapsedChange"
> & {
  runtime: GraphCanvasRuntime;
  groups: GraphCanvasGroup[];
  committedAnnotations: GraphEditorAnnotation[];
  nodeScene: GraphCanvasNodeScene;
  commitSelectionState: GraphCanvasSelectionModel["commitSelectionState"];
  bringBoundsIntoView: GraphCanvasViewportCommands["bringBoundsIntoView"];
  setFocusedAnnotationId: (annotationId: string | null) => void;
}) {
  // Node finder (#161): open state is controllable; the search entries exist only while it is open.
  const finderOptions = resolveGraphCanvasNodeFinder(nodeFinder);
  const [internalFinderOpen, setInternalFinderOpen] = React.useState(false);
  const finderOpen = finderOptions.enabled && (nodeFinderOpen ?? internalFinderOpen);
  const setFinderOpen = (open: boolean) => {
    if (nodeFinderOpen === undefined) {
      setInternalFinderOpen(open);
    }
    onNodeFinderOpenChange?.(open);
  };
  const getNodeSearchText = finderOptions.getNodeSearchText;
  const nodeSearch = React.useMemo(() => {
    if (!finderOpen) {
      return null;
    }
    if (workRef.current) workRef.current.nodeScans += 1;
    // Members of a collapsed group (#162) stay findable: choosing one reveals it.
    return createGraphEditorNodeSearch(nodes, {
      groups,
      getNodeSearchText,
      excludeNodeIds: collapseMembership ? hostHiddenNodeIdSet : hiddenNodeIdSet,
      // Notes are found by their text (#218); a note on a node the host hides is not.
      annotations:
        committedAnnotations.length > 0
          ? committedAnnotations.filter(
              (annotation) => !isGraphCanvasAnnotationHidden(annotation, hostHiddenNodeIdSet),
            )
          : undefined,
    });
  }, [
    committedAnnotations,
    collapseMembership,
    finderOpen,
    getNodeSearchText,
    groups,
    hiddenNodeIdSet,
    hostHiddenNodeIdSet,
    nodes,
  ]);
  const finderLimit = finderOptions.limit;
  const searchNodes = React.useCallback(
    (query: string): GraphEditorNodeSearchResults => {
      const results = nodeSearch?.search(query, { limit: finderLimit }) ?? noNodeSearchResults;
      const work = workRef.current;
      if (work && results.candidates > 0) {
        work.nodeSearches += 1;
        work.nodeSearchCandidates += results.candidates;
      }
      return results;
    },
    [finderLimit, nodeSearch],
  );
  // A chosen result's node receives DOM focus once it has rendered (it is pinned while culling);
  // selection and viewport are already committed when it is chosen.
  const [pendingNodeFocus, setPendingNodeFocus] = React.useState<string | null>(null);
  // A chosen node inside a collapsed group (#162), focused once the host has expanded the group.
  // It waits for the next membership the host renders, however late the host applies the change.
  const [pendingNodeReveal, setPendingNodeReveal] = React.useState<{
    nodeId: string;
    membership: typeof collapseMembership;
  } | null>(null);

  /**
   * Focuses a found node (#161): selects it, keeps it rendered as the keyboard target and brings
   * it into view in the same event; selection and viewport are two changes a host composes in
   * call order (#208). DOM focus follows once the node has rendered. The document never changes.
   */
  const focusFoundNode = (nodeId: string, reveal = true) => {
    // A member of a collapsed group (#162): the group expands first, and the node is focused once
    // it renders. Read-only, or when the host takes no collapse changes, the card is focused.
    const hidingGroupId = collapseMembership?.groupIdByNodeId.get(nodeId);
    if (hidingGroupId && nodeBounds.has(nodeId) && !hostHiddenNodeIdSet.has(nodeId)) {
      if (reveal && !readOnly && onGroupCollapsedChange) {
        onGroupCollapsedChange(hidingGroupId, false);
        setPendingNodeReveal({ nodeId, membership: collapseMembership });
        return;
      }
      commitSelectionState({
        nodeIds: [],
        edgeIds: [],
        groupIds: [hidingGroupId],
        primary: { type: "group", id: hidingGroupId },
      });
      bringFoundNodeIntoView(nodeId);
      setPendingNodeFocus(nodeId);
      return;
    }
    if (!nodeBounds.has(nodeId) || hiddenNodeIdSet.has(nodeId)) {
      return;
    }
    interaction.setKeyboardTarget(nodeId);
    commitSelectionState({
      nodeIds: [nodeId],
      edgeIds: [],
      primary: { type: "node", id: nodeId },
    });
    bringFoundNodeIntoView(nodeId);
    setPendingNodeFocus(nodeId);
  };

  /** A node still inside a collapsed group (#162) is shown by its card. */
  const getFoundNodeCard = (nodeId: string) => {
    const hidingGroupId = collapseMembership?.groupIdByNodeId.get(nodeId);
    return hidingGroupId ? collapseProjection?.groupById.get(hidingGroupId) : undefined;
  };

  /** Brings a found node, or the card that stands for it, into view. */
  const bringFoundNodeIntoView = (nodeId: string) => {
    const bounds = getFoundNodeCard(nodeId)?.bounds ?? nodeBounds.get(nodeId);
    if (bounds) {
      bringFoundBoundsIntoView(bounds);
    }
  };

  /**
   * Focuses a found note (#218): brings its box into view and moves DOM focus to it once it has
   * rendered (it is pinned while focused). A note on a node inside a collapsed group reveals that
   * node instead, and the note returns with it. The document and the selection never change.
   */
  const focusFoundAnnotation = (annotationId: string) => {
    const annotation = committedAnnotations.find((candidate) => candidate.id === annotationId);
    if (!annotation) {
      return;
    }
    const target = annotation.attachedTo;
    if (target?.type === "node" && hiddenNodeIdSet.has(target.id)) {
      focusFoundNode(target.id);
      return;
    }
    bringFoundBoundsIntoView(getGraphEditorAnnotationBounds(annotation));
    setFocusedAnnotationId(annotation.id);
    setPendingAnnotationFocus(annotation.id);
  };

  const bringFoundBoundsIntoView = (bounds: GraphEditorBounds) =>
    bringBoundsIntoView(bounds, finderOptions.focusZoom);

  /**
   * Moves DOM focus to the found node (or its card), so it draws in full detail and the keyboard
   * continues from it.
   */
  const focusFoundNodeElement = (nodeId: string) => {
    const card = getFoundNodeCard(nodeId);
    if (card) {
      [
        ...(viewportRef.current?.querySelectorAll<HTMLElement>(
          "[data-slot='workflow-builder-group']",
        ) ?? []),
      ]
        .find((element) => element.dataset.groupId === card.groupId)
        ?.focus({ preventScroll: true });
      return;
    }
    const nodeElement = [
      ...(viewportRef.current?.querySelectorAll<HTMLElement>(
        "[data-slot='workflow-builder-node']",
      ) ?? []),
    ].find((element) => element.dataset.nodeId === nodeId);
    (
      nodeElement?.querySelector<HTMLElement>("[data-slot='workflow-node-select']") ?? nodeElement
    )?.focus({ preventScroll: true });
  };
  const focusFoundNodeElementRef = React.useRef(focusFoundNodeElement);
  focusFoundNodeElementRef.current = focusFoundNodeElement;

  /** Opens the node finder, or moves focus back into it when it is already open. */
  const openFinder = () => {
    if (finderOpen) {
      surfaceRef.current
        ?.querySelector<HTMLElement>("[data-slot='workflow-builder-node-finder-input']")
        ?.focus({ preventScroll: true });
      return;
    }
    setFinderOpen(true);
  };

  const chooseFoundNode = (result: GraphEditorNodeSearchResult) => {
    setFinderOpen(false);
    if (result.kind === "annotation") {
      focusFoundAnnotation(result.nodeId);
      return;
    }
    focusFoundNode(result.nodeId);
  };

  // A found note receives DOM focus once it has rendered (#218).
  const [pendingAnnotationFocus, setPendingAnnotationFocus] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!pendingAnnotationFocus) {
      return;
    }
    setPendingAnnotationFocus(null);
    [
      ...(viewportRef.current?.querySelectorAll<HTMLElement>(
        "[data-slot='workflow-builder-annotation']",
      ) ?? []),
    ]
      .find((element) => element.dataset.annotationId === pendingAnnotationFocus)
      ?.querySelector<HTMLElement>("[data-slot='workflow-builder-annotation-body']")
      ?.focus({ preventScroll: true });
  }, [pendingAnnotationFocus]);

  const closeFinder = (returnFocusTo: Element | null) => {
    setFinderOpen(false);
    const target =
      returnFocusTo instanceof HTMLElement &&
      returnFocusTo.isConnected &&
      returnFocusTo !== returnFocusTo.ownerDocument.body
        ? returnFocusTo
        : surfaceRef.current;
    target?.focus({ preventScroll: true });
  };

  // Once the host has expanded the group, the revealed node is selected and focused; if the group
  // stayed collapsed, its card is.
  const focusFoundNodeRef = React.useRef(focusFoundNode);
  focusFoundNodeRef.current = focusFoundNode;
  React.useEffect(() => {
    if (!pendingNodeReveal || pendingNodeReveal.membership === collapseMembership) {
      return;
    }
    setPendingNodeReveal(null);
    focusFoundNodeRef.current(pendingNodeReveal.nodeId, false);
  }, [collapseMembership, pendingNodeReveal]);

  // The found node is pinned as the keyboard target, so it has rendered by now.
  React.useEffect(() => {
    if (!pendingNodeFocus) {
      return;
    }
    setPendingNodeFocus(null);
    focusFoundNodeElementRef.current(pendingNodeFocus);
  }, [pendingNodeFocus]);

  return {
    chooseFoundNode,
    closeFinder,
    finderEnabled: finderOptions.enabled,
    finderOpen,
    openFinder,
    searchNodes,
  };
}
