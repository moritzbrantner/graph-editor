"use client";

import * as React from "react";

import {
  applyGraphEditorWireTieChange,
  createGraphEditorWireTieId,
  type GraphEditorWireTie,
  type GraphEditorWireTieChange,
} from "../../../core";
import { captureGraphCanvasGesturePointer } from "../gesture-capture";
import { getWorkflowPointer } from "../input-targets";
import type { GraphCanvasProps } from "../types";
import { planGraphCanvasWireTieFromStroke } from "../wire-ties";
import { useGraphCanvasAnnouncement } from "./useGraphCanvasAnnouncement";
import type { GraphCanvasEdgeScene } from "./useGraphCanvasEdgeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";

/** Wire tie edits (#83): stroking new ties, moving and removing them, and their announcements. */
export function useGraphCanvasWireTies({
  runtime: { interaction, surfaceRef, gestureCaptureRef, workRef },
  edges,
  committedWireTies,
  readOnly,
  wireTieMode,
  onWireTiesChange,
  onWireTieModeChange,
  edgeScene: { getEdgeGeometry, renderedEdges },
}: Pick<GraphCanvasProps, "edges" | "onWireTiesChange" | "onWireTieModeChange"> &
  Required<Pick<GraphCanvasProps, "readOnly" | "wireTieMode">> & {
    runtime: GraphCanvasRuntime;
    committedWireTies: GraphEditorWireTie[];
    edgeScene: GraphCanvasEdgeScene;
  }) {
  const canEditWireTies = !readOnly && Boolean(onWireTiesChange);
  // The outcome of the last tie stroke, announced politely (#83).
  const [wireTieStatus, announceWireTie] = useGraphCanvasAnnouncement();

  /** Reports one wire-tie change; returns false when ties are read-only or nothing changes. */
  const commitWireTieChange = (change: GraphEditorWireTieChange) => {
    if (!onWireTiesChange || readOnly) {
      return false;
    }
    if (workRef.current) workRef.current.edgeScans += 1;
    const nextWireTies = applyGraphEditorWireTieChange(
      committedWireTies,
      change,
      new Set(edges.map((edge) => edge.id)),
    );
    if (nextWireTies === committedWireTies) {
      return false;
    }
    onWireTiesChange(nextWireTies, change);
    return true;
  };

  const beginWireTieDrag = (
    event: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>,
    tie: GraphEditorWireTie,
  ) => {
    interaction.beginWireTieDrag(tie.id, getWorkflowPointer(event), { x: tie.x, y: tie.y });
    captureGraphCanvasGesturePointer(gestureCaptureRef, event, surfaceRef.current);
  };

  /** Ends a tie move: a press that moved commits one move, a tap only focuses the tie. */
  const finishWireTieDrag = () => {
    const drag = interaction.endWireTieDrag();
    if (
      !drag ||
      !drag.moved ||
      (drag.position.x === drag.origin.x && drag.position.y === drag.origin.y)
    ) {
      return;
    }
    commitWireTieChange({
      type: "move",
      tieId: drag.tieId,
      x: drag.position.x,
      y: drag.position.y,
    });
  };

  const getWireTieStrokeCandidates = () =>
    renderedEdges.flatMap((edge) => {
      const geometry = getEdgeGeometry(edge.id);
      return geometry ? [{ id: edge.id, cubics: geometry.cubics }] : [];
    });

  /** Ends a tie stroke: `commit` ties the crossed edges, otherwise the preview is discarded. */
  const finishWireTieStroke = (commit: boolean) => {
    const stroke = interaction.endWireTieStroke();
    if (!stroke) {
      return;
    }
    if (wireTieMode) {
      onWireTieModeChange?.(false);
    }
    if (!commit) {
      return;
    }
    const plan = planGraphCanvasWireTieFromStroke(stroke, getWireTieStrokeCandidates());
    if (!plan) {
      announceWireTie("Draw across connections to tie them.");
      return;
    }
    if (
      commitWireTieChange({
        type: "create",
        tie: {
          id: createGraphEditorWireTieId(committedWireTies),
          edgeIds: plan.edgeIds,
          x: plan.position.x,
          y: plan.position.y,
        },
      })
    ) {
      announceWireTie(
        `Tied ${plan.edgeIds.length} ${plan.edgeIds.length === 1 ? "connection" : "connections"}.`,
      );
    }
  };

  const removeWireTie = (tieId: string) => {
    if (commitWireTieChange({ type: "remove", tieIds: [tieId] })) {
      announceWireTie("Removed wire tie; its connections are unchanged.");
      surfaceRef.current?.focus({ preventScroll: true });
    }
  };

  return {
    beginWireTieDrag,
    canEditWireTies,
    commitWireTieChange,
    finishWireTieDrag,
    finishWireTieStroke,
    getWireTieStrokeCandidates,
    removeWireTie,
    wireTieStatus,
  };
}
