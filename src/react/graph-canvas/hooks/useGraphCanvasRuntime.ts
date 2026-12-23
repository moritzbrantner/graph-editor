"use client";

import * as React from "react";

import { clearGraphEditorSelection } from "../../../core";
import type { GraphCanvasGestureCapture } from "../gesture-capture";
import { createGraphCanvasInteractionController } from "../interaction-controller";
import type { GraphCanvasProps } from "../types";

export type GraphCanvasRuntime = ReturnType<typeof useGraphCanvasRuntime>;

/** What lives as long as one mounted canvas and never rerenders it: controller, elements, sinks. */
export function useGraphCanvasRuntime({
  defaultViewport,
  defaultZoom,
  workCounters,
}: Pick<GraphCanvasProps, "defaultViewport" | "defaultZoom" | "workCounters">) {
  const [interaction] = React.useState(() =>
    createGraphCanvasInteractionController({
      defaultViewport,
      defaultZoom,
      defaultSelection: clearGraphEditorSelection(),
    }),
  );
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  /**
   * The element that holds the active gesture's pointer capture. `handOffFrom` (screen pixels) is
   * set while a pressed element holds it: once the pointer leaves the click tolerance around that
   * point, the surface takes the capture.
   */
  const gestureCaptureRef = React.useRef<GraphCanvasGestureCapture | null>(null);
  // Diagnostics sink; read through a ref so passing one never re-runs memos.
  const workRef = React.useRef(workCounters);
  workRef.current = workCounters;

  React.useEffect(() => () => interaction.dispose(), [interaction]);
  // One object for the canvas's lifetime, so handlers can depend on it.
  const [runtime] = React.useState(() => ({
    interaction,
    viewportRef,
    surfaceRef,
    gestureCaptureRef,
    workRef,
  }));
  return runtime;
}
