"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@moritzbrantner/ui";
import * as React from "react";

import type {
  GraphCanvasEdge,
  GraphCanvasEdgeMenuContext,
  GraphCanvasEdgeMenuItem,
  GraphCanvasGroup,
  GraphCanvasGroupMenuContext,
  GraphCanvasGroupMenuItem,
} from "../types";

/**
 * The canvas's context menu that is open, or was last open (kept mounted so it can animate
 * closed): an Edge's (#200) or a group's (#221). One menu at a time; opening one replaces the
 * other. `openId` counts opens: each open mounts a fresh menu, so one opened while the last is
 * still animating closed takes focus like any other.
 */
export type GraphCanvasContextMenuState = { openId: number } & (
  | {
      kind: "edge";
      target: GraphCanvasEdge;
      items: GraphCanvasEdgeMenuItem[];
      context: GraphCanvasEdgeMenuContext;
      open: boolean;
    }
  | {
      kind: "group";
      target: GraphCanvasGroup;
      items: GraphCanvasGroupMenuItem[];
      context: GraphCanvasGroupMenuContext;
      open: boolean;
      /** Where focus returns on close: the menu trigger it was opened from, or the frame. */
      returnFocus: "trigger" | "frame";
    }
);

const fallbackMenuLabels: Record<GraphCanvasContextMenuState["kind"], string> = {
  edge: "Connection actions",
  group: "Group actions",
};

/**
 * A canvas context menu: the node menu's primitive (`DropdownMenu`), anchored to a zero-size
 * point fixed at the client position it was opened at (a press, a trigger or a keyboard anchor
 * the canvas chose). Its slots are `workflow-builder-<kind>-menu` and
 * `workflow-builder-<kind>-menu-anchor`, with `data-<kind>-id`. Closing returns focus with
 * `restoreFocus` unless an action moved it elsewhere, such as into a host's node search or
 * rename field.
 */
export function GraphCanvasContextMenu({
  menu,
  label,
  onClose,
  restoreFocus,
}: {
  menu: GraphCanvasContextMenuState;
  label: React.ReactNode;
  onClose: () => void;
  restoreFocus: (menu: GraphCanvasContextMenuState) => void;
}) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  // Opened by a key, the first action takes focus, as from a menu button; otherwise the menu does.
  // Radix only focuses an item for keys pressed while a menu was mounted, and every open mounts a
  // new menu (`openId`). Its menu content takes `onOpenAutoFocus` (the focus scope's mount focus),
  // which DropdownMenu's types leave out.
  const openAutoFocus = {
    onOpenAutoFocus: (event: Event) => {
      const first =
        menu.context.input === "keyboard"
          ? contentRef.current?.querySelector<HTMLElement>("[role='menuitem']:not([data-disabled])")
          : null;
      if (first) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    },
  } as object;
  const menuLabel = typeof label === "string" ? label : fallbackMenuLabels[menu.kind];
  const items =
    menu.kind === "edge"
      ? menu.items.map((item) => ({
          item,
          select: () => item.onSelect?.(menu.target, menu.context),
        }))
      : menu.items.map((item) => ({
          item,
          select: () => item.onSelect?.(menu.target, menu.context),
        }));
  return (
    <DropdownMenu
      open={menu.open}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <span
          data-slot={`workflow-builder-${menu.kind}-menu-anchor`}
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none fixed size-0"
          style={{ left: menu.context.clientPoint.x, top: menu.context.clientPoint.y }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        {...openAutoFocus}
        ref={contentRef}
        data-slot={`workflow-builder-${menu.kind}-menu`}
        {...{ [`data-${menu.kind}-id`]: menu.target.id }}
        align="start"
        sideOffset={4}
        // Flush with the screen edge, rounding to device pixels can put the menu past it.
        collisionPadding={8}
        className="min-w-48"
        aria-label={menuLabel}
        // The menu is portaled but still inside the canvas's React tree. The canvas never takes its
        // presses as gestures (an overlay press, #214); its keys (Escape, arrows, Delete) also stay
        // away from hosts that wrap the canvas.
        onKeyDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const active = document.activeElement;
          if (
            active &&
            active !== document.body &&
            !contentRef.current?.contains(active) &&
            active.isConnected
          ) {
            return;
          }
          restoreFocus(menu);
        }}
      >
        {label ? <DropdownMenuLabel>{label}</DropdownMenuLabel> : null}
        {items.map(({ item, select }) => (
          <DropdownMenuItem
            key={item.id}
            data-item-id={item.id}
            disabled={item.disabled}
            variant={item.destructive ? "destructive" : "default"}
            onSelect={select}
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
