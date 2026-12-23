"use client";

import * as React from "react";

import {
  getGraphEditorAnnotationBounds,
  type GraphEditorAnnotation,
  type GraphEditorBounds,
  type GraphEditorWireTie,
} from "../../../core";
import { isGraphCanvasAnnotationHidden } from "../annotations";
import { isGraphCanvasOverlayTarget } from "../input-targets";
import { isGraphCanvasChromeTarget } from "../node-finder";
import { getGraphCanvasVisibleGraphBounds } from "../render-plan";
import {
  getGraphCanvasModifierState,
  getGraphCanvasWheelDelta,
  getGraphCanvasWheelPan,
  getGraphCanvasWheelZoomFactor,
  graphCanvasDefaultSurfaceGestures,
  resolveGraphCanvasWheelAction,
} from "../surface-gestures";
import type { GraphCanvasProps } from "../types";
import {
  getGraphCanvasBoundsUnion,
  getGraphCanvasViewportForBounds,
  type GraphCanvasViewportArea,
  type GraphCanvasViewportControl,
  isGraphCanvasBoundsInView,
} from "../viewport";
import { getGraphCanvasWireTieBounds } from "../wire-ties";
import type { GraphCanvasEdgeScene } from "./useGraphCanvasEdgeScene";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";

/** Screen pixels kept free around a node the finder brings into view (#161). */
const graphCanvasFocusPadding = 32;

export type GraphCanvasViewportCommands = ReturnType<typeof useGraphCanvasViewportCommands>;

/** Viewport moves that are no drag: toolbar and host zoom, fit, bringing bounds into view, wheel. */
export function useGraphCanvasViewportCommands({
  runtime: { interaction, surfaceRef },
  viewportControlRef,
  canvasSize,
  minZoom,
  maxZoom,
  enablePan,
  enableWheelZoom,
  surfaceGestures,
  nodes,
  committedWireTies,
  committedAnnotations,
  nodeScene: { groupBounds, hiddenNodeIdSet, nodeBounds },
  tieRoutes,
}: Pick<GraphCanvasProps, "viewportControlRef" | "canvasSize" | "surfaceGestures" | "nodes"> &
  Required<Pick<GraphCanvasProps, "minZoom" | "maxZoom" | "enablePan" | "enableWheelZoom">> & {
    runtime: GraphCanvasRuntime;
    committedWireTies: GraphEditorWireTie[];
    committedAnnotations: GraphEditorAnnotation[];
    nodeScene: GraphCanvasNodeScene;
    tieRoutes: GraphCanvasEdgeScene["tieRoutes"];
  }) {
  /**
   * Toolbar zoom keeps the graph point at the middle of the visible surface in place, so stepping
   * back in after a fit or an overview returns to the same place (#160).
   */
  const commitZoom = (nextZoom: number) => {
    const surface = surfaceRef.current;
    const { zoom } = interaction.getViewport();
    if (!surface || !(surface.clientWidth > 0) || !(zoom > 0)) {
      interaction.setZoom(nextZoom);
      return;
    }
    interaction.zoomAt(
      {
        x: surface.scrollLeft + surface.clientWidth / 2,
        y: surface.scrollTop + surface.clientHeight / 2,
      },
      nextZoom / zoom,
    );
  };

  /** The visible part of the surface once it has a size, else the host's `canvasSize`. */
  const getVisibleSurfaceArea = (): GraphCanvasViewportArea | undefined => {
    const surface = surfaceRef.current;
    return surface && surface.clientWidth > 0 && surface.clientHeight > 0
      ? {
          width: surface.clientWidth,
          height: surface.clientHeight,
          scrollLeft: surface.scrollLeft,
          scrollTop: surface.scrollTop,
        }
      : canvasSize;
  };

  /**
   * Fits what the canvas draws: the visible nodes, group frames (a collapsed group by its card,
   * #162), wire ties and notes, centered in the visible surface within `minZoom` and `maxZoom`
   * (#206).
   */
  const fitView = () => {
    const area = getVisibleSurfaceArea();
    const bounds = area
      ? getGraphCanvasBoundsUnion([
          ...nodes.flatMap((node) => {
            const box = hiddenNodeIdSet.has(node.id) ? undefined : nodeBounds.get(node.id);
            return box ? [box] : [];
          }),
          ...groupBounds.map((group) => group.bounds),
          ...committedWireTies.flatMap((tie) => {
            const memberCount = tie.edgeIds.filter(
              (edgeId) => tieRoutes.get(edgeId)?.tieId === tie.id,
            ).length;
            return memberCount > 0 ? [getGraphCanvasWireTieBounds(tie, memberCount)] : [];
          }),
          // Notes (#218) by their full box, so fitting never crops one at the next detail level.
          ...committedAnnotations.flatMap((annotation) =>
            isGraphCanvasAnnotationHidden(annotation, hiddenNodeIdSet)
              ? []
              : [getGraphEditorAnnotationBounds(annotation)],
          ),
        ])
      : null;
    if (!area || !bounds) {
      interaction.commitViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }
    interaction.commitViewport(
      getGraphCanvasViewportForBounds(bounds, area, { minZoom, maxZoom, align: "center" }),
    );
  };

  const getVisibleGraphBounds = () => {
    const area = getVisibleSurfaceArea();
    return area
      ? getGraphCanvasVisibleGraphBounds({
          width: area.width,
          height: area.height,
          scrollLeft: area.scrollLeft ?? 0,
          scrollTop: area.scrollTop ?? 0,
          viewport: interaction.getViewport(),
        })
      : null;
  };

  /**
   * Unless `bounds` already sit inside the visible surface at a useful zoom, centers them at
   * `focusZoom` (or the current, closer zoom), zooming out as far as needed for them to fit,
   * within `minZoom` and `maxZoom`.
   */
  const bringBoundsIntoView = (bounds: GraphEditorBounds, focusZoom: number) => {
    const area = getVisibleSurfaceArea();
    if (area) {
      const viewport = interaction.getViewport();
      const next = getGraphCanvasViewportForBounds(bounds, area, {
        minZoom,
        maxZoom,
        padding: graphCanvasFocusPadding,
        zoom: Math.max(viewport.zoom, focusZoom),
        align: "center",
      });
      if (
        next.zoom !== viewport.zoom ||
        !isGraphCanvasBoundsInView(bounds, viewport, area, graphCanvasFocusPadding)
      ) {
        interaction.commitViewport(next);
      }
    }
  };

  const viewportControl = React.useRef({ zoomTo: commitZoom, fitView, getVisibleGraphBounds });
  viewportControl.current.zoomTo = commitZoom;
  viewportControl.current.fitView = fitView;
  viewportControl.current.getVisibleGraphBounds = getVisibleGraphBounds;
  React.useImperativeHandle(
    viewportControlRef,
    (): GraphCanvasViewportControl => ({
      zoomTo: (nextZoom) => viewportControl.current.zoomTo(nextZoom),
      fitView: () => viewportControl.current.fitView(),
      getVisibleBounds: () => viewportControl.current.getVisibleGraphBounds(),
    }),
    [],
  );

  /**
   * Wheel pan and zoom, as the surface gesture bindings choose (#191). An unmapped wheel stays the
   * browser's (native scrolling of the surface), and so does a wheel over a popover inside the
   * canvas, which scrolls its own list.
   */
  const handleWheel = (event: WheelEvent) => {
    const surface = event.currentTarget;
    if (
      !(surface instanceof HTMLElement) ||
      isGraphCanvasOverlayTarget(event.target, surface) ||
      isGraphCanvasChromeTarget(event.target)
    ) {
      return;
    }
    const action = resolveGraphCanvasWheelAction(
      surfaceGestures,
      getGraphCanvasModifierState(event),
      { pan: enablePan, marquee: false, zoom: enableWheelZoom, wireTie: false },
    );
    if (action === "none") {
      return;
    }

    event.preventDefault();
    const delta = getGraphCanvasWheelDelta(event, {
      width: surface.clientWidth,
      height: surface.clientHeight,
    });
    if (action === "zoom") {
      const surfaceRect = surface.getBoundingClientRect();
      // The viewport transform lives in the scrolled content, so the anchor includes the scroll.
      interaction.zoomAt(
        {
          x: event.clientX - surfaceRect.left - surface.clientLeft + surface.scrollLeft,
          y: event.clientY - surfaceRect.top - surface.clientTop + surface.scrollTop,
        },
        getGraphCanvasWheelZoomFactor(
          surfaceGestures?.wheelZoom ?? graphCanvasDefaultSurfaceGestures.wheelZoom,
          delta,
        ),
      );
      return;
    }
    interaction.panBy(getGraphCanvasWheelPan(action, delta));
  };
  // A native, non-passive listener: React's wheel listener is passive and cannot keep the browser
  // from scrolling or zooming the page. The ref hands it the latest props without resubscribing.
  const handleWheelRef = React.useRef(handleWheel);
  handleWheelRef.current = handleWheel;
  React.useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    const listener = (event: WheelEvent) => handleWheelRef.current(event);
    surface.addEventListener("wheel", listener, { passive: false });
    return () => surface.removeEventListener("wheel", listener);
  }, []);

  return { bringBoundsIntoView, commitZoom, fitView, getVisibleGraphBounds };
}
