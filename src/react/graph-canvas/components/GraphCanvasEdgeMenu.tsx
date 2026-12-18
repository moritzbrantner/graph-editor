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
} from "../index-core";

/** An Edge menu that is open, or was last open (kept mounted so it can animate closed). */
export type GraphCanvasEdgeMenuState = {
  edge: GraphCanvasEdge;
  items: GraphCanvasEdgeMenuItem[];
  context: GraphCanvasEdgeMenuContext;
  open: boolean;
};

/**
 * The Edge context menu (#200). It is the node menu's primitive (`DropdownMenu`), anchored to a
 * zero-size point fixed at the client position of the press, or of the middle of the Edge when
 * opened from the keyboard. Closing returns focus to the Edge unless an action moved it elsewhere,
 * such as into a host's node search.
 */
export function GraphCanvasEdgeMenu({
  menu,
  label,
  onClose,
  restoreFocus,
}: {
  menu: GraphCanvasEdgeMenuState;
  label: React.ReactNode;
  onClose: () => void;
  restoreFocus: (edgeId: string) => void;
}) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const menuLabel = typeof label === "string" ? label : "Connection actions";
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
          data-slot="workflow-builder-edge-menu-anchor"
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none fixed size-0"
          style={{ left: menu.context.clientPoint.x, top: menu.context.clientPoint.y }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        ref={contentRef}
        data-slot="workflow-builder-edge-menu"
        data-edge-id={menu.edge.id}
        align="start"
        sideOffset={4}
        className="min-w-48"
        aria-label={menuLabel}
        // The menu is portaled but still inside the canvas's React tree: its keys (Escape, arrows,
        // Delete) and presses are the menu's, never canvas shortcuts or gestures.
        onKeyDown={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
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
          restoreFocus(menu.edge.id);
        }}
      >
        {label ? <DropdownMenuLabel>{label}</DropdownMenuLabel> : null}
        {menu.items.map((item) => (
          <DropdownMenuItem
            key={item.id}
            data-item-id={item.id}
            disabled={item.disabled}
            variant={item.destructive ? "destructive" : "default"}
            onSelect={() => item.onSelect?.(menu.edge, menu.context)}
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
