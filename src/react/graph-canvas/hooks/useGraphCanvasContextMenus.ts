"use client";

import * as React from "react";

import type { GraphCanvasContextMenuState } from "../components/GraphCanvasContextMenu";
import { getGraphCanvasEdgeAnchorPoint } from "../edge-drop";
import { getGraphCanvasPointerPoint, getWorkflowPointer } from "../input-targets";
import { isBeyondClickTolerance } from "../interaction-controller";
import { getWorkflowEdgeEndpointPoint } from "../port-geometry";
import { isGraphCanvasSelectionItemSelected } from "../selection";
import type {
  GraphCanvasEdge,
  GraphCanvasEdgeMenuContext,
  GraphCanvasGroup,
  GraphCanvasGroupMenuContext,
  GraphCanvasPoint,
  GraphCanvasProps,
} from "../types";
import type { GraphCanvasEdgeScene } from "./useGraphCanvasEdgeScene";
import type { GraphCanvasNodeScene } from "./useGraphCanvasNodeScene";
import type { GraphCanvasRuntime } from "./useGraphCanvasRuntime";
import type { GraphCanvasSelectionModel } from "./useGraphCanvasSelection";

/** A touch press held this long on an Edge (#200) or a group frame (#221) opens its menu. */
const graphCanvasMenuLongPressDelay = 500;

export type GraphCanvasContextMenus = ReturnType<typeof useGraphCanvasContextMenus>;

/** The Edge (#200) and group (#221) context menus: right-click, long-press, keys and focus. */
export function useGraphCanvasContextMenus({
  runtime: { interaction, viewportRef, surfaceRef },
  getEdgeMenuItems,
  getGroupMenuItems,
  selection: { selectEdge, selectItem },
  nodeScene: { layoutOptions, nodeById },
  edgeScene: { edgePortPoints, getEdgeGeometry },
  abortGestures,
}: Pick<GraphCanvasProps, "getEdgeMenuItems" | "getGroupMenuItems"> & {
  runtime: GraphCanvasRuntime;
  selection: GraphCanvasSelectionModel;
  nodeScene: GraphCanvasNodeScene;
  edgeScene: GraphCanvasEdgeScene;
  abortGestures: () => void;
}) {
  // The open menu, and a touch press that opens one after a long press.
  const [contextMenu, setContextMenu] = React.useState<GraphCanvasContextMenuState | null>(null);
  /**
   * The target whose menu is open (`edge:<id>` or `group:<id>`), read at event time to ignore a
   * second open of the same menu.
   */
  const contextMenuOpenRef = React.useRef<string | null>(null);
  const menuLongPressRef = React.useRef<{
    pointerId: number;
    start: GraphCanvasPoint;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  /** Opens the Edge menu when the host offers actions for `edge`; returns whether it opened. */
  const openEdgeMenu = (edge: GraphCanvasEdge, context: GraphCanvasEdgeMenuContext) => {
    const items = getEdgeMenuItems?.(edge) ?? [];
    if (items.length === 0) {
      return false;
    }
    if (
      !isGraphCanvasSelectionItemSelected(interaction.getSelection(), { type: "edge", id: edge.id })
    ) {
      selectEdge(edge);
    }
    cancelMenuLongPress();
    contextMenuOpenRef.current = `edge:${edge.id}`;
    setContextMenu((current) => ({
      kind: "edge",
      target: edge,
      items,
      context,
      open: true,
      openId: (current?.openId ?? 0) + 1,
    }));
    return true;
  };

  /**
   * Opens a group's menu (#221) when the host offers actions for it; returns whether it opened. A
   * group drag the press started (a touch long-press) ends first, unmoved, so the finger lifting
   * off the menu moves nothing.
   */
  const openGroupMenu = (
    group: GraphCanvasGroup,
    context: GraphCanvasGroupMenuContext,
    returnFocus: "trigger" | "frame",
  ) => {
    const items = getGroupMenuItems?.(group) ?? [];
    if (items.length === 0) {
      return false;
    }
    cancelMenuLongPress();
    if (interaction.getState().nodeDrag) {
      abortGestures();
    }
    if (
      !isGraphCanvasSelectionItemSelected(interaction.getSelection(), {
        type: "group",
        id: group.id,
      })
    ) {
      selectItem({ type: "group", id: group.id });
    }
    contextMenuOpenRef.current = `group:${group.id}`;
    setContextMenu((current) => ({
      kind: "group",
      target: group,
      items,
      context,
      open: true,
      returnFocus,
      openId: (current?.openId ?? 0) + 1,
    }));
    return true;
  };

  const closeContextMenu = React.useCallback(() => {
    contextMenuOpenRef.current = null;
    setContextMenu((current) => (current?.open ? { ...current, open: false } : current));
  }, []);

  /**
   * Back to what the menu belonged to (the Edge, or the group's trigger or frame), or to the canvas
   * when it is gone.
   */
  const restoreContextMenuFocus = React.useCallback((menu: GraphCanvasContextMenuState) => {
    const surface = surfaceRef.current;
    const slot =
      menu.kind === "edge"
        ? "workflow-builder-edge-hit"
        : menu.returnFocus === "trigger"
          ? "workflow-builder-group-menu-trigger"
          : "workflow-builder-group";
    const element = [
      ...(surface?.querySelectorAll<HTMLElement | SVGElement>(`[data-slot='${slot}']`) ?? []),
    ].find((candidate) =>
      menu.kind === "edge"
        ? candidate.dataset.edgeId === menu.target.id
        : candidate.dataset.groupId === menu.target.id,
    );
    (element ?? surface)?.focus({ preventScroll: true });
  }, []);

  const cancelMenuLongPress = () => {
    const press = menuLongPressRef.current;
    if (press) {
      clearTimeout(press.timer);
      menuLongPressRef.current = null;
    }
  };
  React.useEffect(
    () => () => {
      const press = menuLongPressRef.current;
      if (press) clearTimeout(press.timer);
    },
    [],
  );

  /**
   * Starts a touch long-press that calls `open` at the press point unless the finger moves past
   * the click tolerance or lifts first (#200, #221). Other pointers start nothing.
   */
  const startMenuLongPress = (
    event: React.PointerEvent<Element>,
    open: (context: GraphCanvasEdgeMenuContext) => void,
  ) => {
    if (event.pointerType !== "touch" || !event.isPrimary) {
      return;
    }
    cancelMenuLongPress();
    const start = getWorkflowPointer(event);
    const graphPoint = getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom,
    );
    menuLongPressRef.current = {
      pointerId: event.pointerId,
      start,
      timer: setTimeout(() => {
        menuLongPressRef.current = null;
        open({ input: "pointer", clientPoint: start, graphPoint });
      }, graphCanvasMenuLongPressDelay),
    };
  };

  /** Ends a pending long-press once its finger moves past the click tolerance. */
  const trackMenuLongPress = (event: React.PointerEvent<Element>) => {
    const press = menuLongPressRef.current;
    if (
      press &&
      press.pointerId === event.pointerId &&
      isBeyondClickTolerance(press.start, getWorkflowPointer(event))
    ) {
      cancelMenuLongPress();
    }
  };

  /** The press point of a right-click, in client and graph coordinates. */
  const getContextMenuPressContext = (
    event: React.MouseEvent<Element>,
  ): GraphCanvasEdgeMenuContext => ({
    input: "pointer",
    clientPoint: getWorkflowPointer(event),
    graphPoint: getGraphCanvasPointerPoint(
      event,
      viewportRef.current,
      interaction.getViewport().zoom,
    ),
  });

  /** The client point of a graph point at the current pan and zoom. */
  const getGraphCanvasClientPoint = (point: GraphCanvasPoint): GraphCanvasPoint => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const { zoom } = interaction.getViewport();
    return rect ? { x: rect.left + point.x * zoom, y: rect.top + point.y * zoom } : point;
  };

  /** The graph point of a client point at the current pan and zoom. */
  const getGraphCanvasGraphPoint = (point: GraphCanvasPoint): GraphCanvasPoint => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const { zoom } = interaction.getViewport();
    return rect && zoom > 0
      ? { x: (point.x - rect.left) / zoom, y: (point.y - rect.top) / zoom }
      : point;
  };

  /**
   * Where a group menu opened from its trigger or the keyboard is anchored (#221): below the
   * trigger while it is in view, else at the visible part of the frame's header or the card's, so
   * a group wider or taller than the visible canvas still gets its menu on screen.
   */
  const getGroupMenuAnchor = (
    groupId: string,
    input: "pointer" | "keyboard",
  ): GraphCanvasGroupMenuContext => {
    const surface = surfaceRef.current;
    const find = (slot: string) =>
      [...(surface?.querySelectorAll<HTMLElement>(`[data-slot='${slot}']`) ?? [])].find(
        (element) => element.dataset.groupId === groupId,
      );
    const visible = surface?.getBoundingClientRect();
    const trigger = find("workflow-builder-group-menu-trigger")?.getBoundingClientRect();
    const inView = (rect: DOMRect) =>
      !visible ||
      (rect.left >= visible.left &&
        rect.right <= visible.right &&
        rect.top >= visible.top &&
        rect.bottom <= visible.bottom);
    let clientPoint: GraphCanvasPoint;
    if (trigger && (trigger.width > 0 || trigger.height > 0) && inView(trigger)) {
      clientPoint = { x: trigger.left, y: trigger.bottom };
    } else {
      const frameRect = find("workflow-builder-group")?.getBoundingClientRect();
      const inset = 8;
      const clamp = (value: number, min: number, max: number) =>
        Math.min(Math.max(value, min), Math.max(min, max));
      clientPoint =
        frameRect && visible
          ? {
              x: clamp(frameRect.left + inset, visible.left + inset, visible.right - inset),
              y: clamp(frameRect.top, visible.top + inset, visible.bottom - inset),
            }
          : frameRect
            ? { x: frameRect.left, y: frameRect.top }
            : { x: 0, y: 0 };
    }
    return { input, clientPoint, graphPoint: getGraphCanvasGraphPoint(clientPoint) };
  };

  /** Right-click and long-press on one group's frame or card (#221); none without the seam. */
  const getGroupFrameMenuHandlers = (group: GraphCanvasGroup) =>
    getGroupMenuItems
      ? {
          "aria-haspopup": "menu" as const,
          onContextMenu: (event: React.MouseEvent<HTMLDivElement>) => {
            event.preventDefault();
            event.stopPropagation();
            cancelMenuLongPress();
            // A long press already opened it, or the keyboard did before its native event.
            if (contextMenuOpenRef.current === `group:${group.id}`) {
              return;
            }
            openGroupMenu(group, getContextMenuPressContext(event), "frame");
          },
          onPointerMove: trackMenuLongPress,
          onPointerUp: cancelMenuLongPress,
          onPointerCancel: cancelMenuLongPress,
        }
      : null;

  /** ContextMenu or Shift+F10 on a focused frame or card opens the group's menu (#221). */
  const handleGroupMenuKey = (
    event: React.KeyboardEvent<HTMLDivElement>,
    group: GraphCanvasGroup,
  ) => {
    if (!getGroupMenuItems || !isContextMenuKey(event)) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    openGroupMenu(group, getGroupMenuAnchor(group.id, "keyboard"), "frame");
    return true;
  };

  /** Edge-menu handlers for one Edge's hit path; none without `getEdgeMenuItems`. */
  const getEdgeMenuHandlers = (edge: GraphCanvasEdge) =>
    getEdgeMenuItems
      ? {
          "aria-haspopup": "menu" as const,
          onContextMenu: (event: React.MouseEvent<SVGPathElement>) => {
            event.preventDefault();
            cancelMenuLongPress();
            // A long press already opened it, or the keyboard did before its native event.
            if (contextMenuOpenRef.current === `edge:${edge.id}`) {
              return;
            }
            openEdgeMenu(edge, getContextMenuPressContext(event));
          },
          onPointerDown: (event: React.PointerEvent<SVGPathElement>) =>
            startMenuLongPress(event, (context) => openEdgeMenu(edge, context)),
          onPointerMove: trackMenuLongPress,
          onPointerUp: cancelMenuLongPress,
          onPointerCancel: cancelMenuLongPress,
        }
      : null;

  /** ContextMenu or Shift+F10 on a focused Edge opens its menu at the Edge's middle. */
  const handleEdgeMenuKey = (event: React.KeyboardEvent<SVGPathElement>, edge: GraphCanvasEdge) => {
    if (!getEdgeMenuItems || !isContextMenuKey(event)) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    const geometry = getEdgeGeometry(edge.id);
    const graphPoint = geometry
      ? getGraphCanvasEdgeAnchorPoint(geometry.cubics)
      : getWorkflowEdgeEndpointPoint(nodeById, edge, "source", edgePortPoints, layoutOptions);
    openEdgeMenu(edge, {
      input: "keyboard",
      graphPoint,
      clientPoint: getGraphCanvasClientPoint(graphPoint),
    });
    return true;
  };

  return {
    closeContextMenu,
    contextMenu,
    getEdgeMenuHandlers,
    getGroupFrameMenuHandlers,
    getGroupMenuAnchor,
    handleEdgeMenuKey,
    handleGroupMenuKey,
    openGroupMenu,
    restoreContextMenuFocus,
    startMenuLongPress,
  };
}

/** Whether a key opens a context menu: ContextMenu, or Shift+F10. */
const isContextMenuKey = (event: React.KeyboardEvent<Element>) =>
  event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
