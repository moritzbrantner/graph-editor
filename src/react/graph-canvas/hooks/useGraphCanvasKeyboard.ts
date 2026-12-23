"use client";

import * as React from "react";

import { clearGraphEditorSelection } from "../../../core";
import { isGraphNodeContentTarget } from "../../nodes";
import { releaseGraphCanvasGestureCapture } from "../gesture-capture";
import { isGraphCanvasEditableTarget, isGraphCanvasOverlayTarget } from "../input-targets";
import {
  getGraphCanvasKeyboardDirection,
  getGraphCanvasKeyboardNudgeDelta,
  getGraphCanvasNudgeNodeIds,
  getNextGraphCanvasNodeSelection,
  nudgeGraphCanvasNodes,
} from "../keyboard";
import { isGraphCanvasChromeTarget } from "../node-finder";
import type { GraphCanvasGroup, GraphCanvasKeyboardDirection, GraphCanvasProps } from "../types";
import type { GraphCanvasDependencyTraceModel } from "./useGraphCanvasDependencyTrace";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

export type GraphCanvasKeyboardProps = {
  isCancelKeyboardEvent?: (event: React.KeyboardEvent<HTMLDivElement>) => boolean;
  /**
   * Internal: replaces the built-in bare-arrow key matching for directional node navigation, so a
   * host with configurable hotkeys reuses this canvas's spatial index instead of scanning nodes.
   */
  getKeyboardNavigationDirection?: (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => GraphCanvasKeyboardDirection | null;
};

/** The canvas's keys: cancel, find, spatial navigation, nudging and deletion. */
export function useGraphCanvasKeyboard({
  runtime: { interaction, gestureCaptureRef, workRef },
  nodes,
  groups,
  hiddenNodeIds,
  readOnly,
  wireTieMode,
  onWireTieModeChange,
  onNodesChange,
  onNodesChangeEnd,
  onConnectionCancel,
  isCancelKeyboardEvent,
  getKeyboardNavigationDirection,
  nodeScene: { collapseMembership, hiddenNodeIdSet, layoutOptions, nodeById, nodeIndex },
  selection: { commitSelectionState, currentSelectedNodeId, currentSelection },
  dependencyTrace: { changeDependencyTrace, traceActive },
  clearConnectionRejection,
  finderEnabled,
  openFinder,
  deleteSelection,
}: Pick<
  GraphCanvasProps,
  | "nodes"
  | "hiddenNodeIds"
  | "readOnly"
  | "wireTieMode"
  | "onWireTieModeChange"
  | "onNodesChange"
  | "onNodesChangeEnd"
  | "onConnectionCancel"
> &
  GraphCanvasKeyboardProps & {
    runtime: GraphCanvasRuntime;
    groups: GraphCanvasGroup[];
    nodeScene: GraphCanvasNodeScene;
    selection: GraphCanvasSelectionModel;
    dependencyTrace: GraphCanvasDependencyTraceModel;
    clearConnectionRejection: () => void;
    finderEnabled: boolean;
    openFinder: () => void;
    deleteSelection: () => void;
  }) {
  /** Selects the nearest node in `direction` through the retained spatial index. */
  const navigateKeyboardSelection = (direction: GraphCanvasKeyboardDirection) => {
    const nextNode = getNextGraphCanvasNodeSelection(
      nodes,
      currentSelectedNodeId,
      direction,
      layoutOptions,
      hiddenNodeIdSet,
      nodeIndex,
      nodeById,
      workRef.current,
    );
    if (!nextNode) {
      return false;
    }
    interaction.setKeyboardTarget(nextNode.id);
    commitSelectionState({
      nodeIds: [nextNode.id],
      edgeIds: [],
      primary: { type: "node", id: nextNode.id },
    });
    return true;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Consumer content inside a node (body, title, port or minimized content) owns its keys, like
    // an editable field: Delete or Shift+Arrow on a body button never deletes or moves the node.
    // An overlay the canvas opened, such as a node menu, owns its keys too (#214).
    if (
      isGraphCanvasEditableTarget(event.target) ||
      isGraphNodeContentTarget(event.target) ||
      isGraphCanvasOverlayTarget(event.target, event.currentTarget)
    ) {
      return;
    }

    const shouldCancel = isCancelKeyboardEvent
      ? isCancelKeyboardEvent(event)
      : event.key === "Escape";
    if (shouldCancel) {
      event.preventDefault();
      const { pending, drag } = interaction.getState().connection;
      if (pending || drag?.type === "new") {
        onConnectionCancel?.();
      }
      interaction.cancelGestures();
      // A node drag survives Escape and keeps its capture; any other gesture is gone.
      if (!interaction.getState().nodeDrag) {
        releaseGraphCanvasGestureCapture(gestureCaptureRef);
      }
      if (wireTieMode) {
        onWireTieModeChange?.(false);
      }
      clearConnectionRejection();
      // A dependency trace is cleared first; the selection stays for the next Escape (#161).
      if (traceActive) {
        changeDependencyTrace(null);
        return;
      }
      commitSelectionState(clearGraphEditorSelection());
      return;
    }

    // Canvas chrome (the trace bar's buttons) keeps arrows and Delete to itself.
    if (isGraphCanvasChromeTarget(event.target)) {
      return;
    }

    // Ctrl/Cmd+F opens the node finder (#161).
    if (
      finderEnabled &&
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === "f"
    ) {
      event.preventDefault();
      openFinder();
      return;
    }

    const configuredNavigationDirection = getKeyboardNavigationDirection?.(event) ?? null;
    if (configuredNavigationDirection) {
      event.preventDefault();
      navigateKeyboardSelection(configuredNavigationDirection);
      return;
    }

    const keyboardDirection = getGraphCanvasKeyboardDirection(event.key);

    if (keyboardDirection) {
      if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();

        if (readOnly) {
          return;
        }

        const distance = event.altKey ? 1 : 10;
        const delta = getGraphCanvasKeyboardNudgeDelta(keyboardDirection, distance);
        // Selected groups move with their members, collapsed ones included (#162).
        const nextNodes = nudgeGraphCanvasNodes(
          nodes,
          getGraphCanvasNudgeNodeIds(currentSelection, groups, collapseMembership),
          delta,
          collapseMembership ? new Set(hiddenNodeIds ?? []) : hiddenNodeIdSet,
        );

        if (nextNodes !== nodes) {
          onNodesChange?.(nextNodes);
          onNodesChangeEnd?.(nextNodes);
        }
        return;
      }

      if (
        !getKeyboardNavigationDirection &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        if (navigateKeyboardSelection(keyboardDirection)) {
          event.preventDefault();
        }
        return;
      }
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSelection();
    }
  };
  return handleKeyDown;
}
