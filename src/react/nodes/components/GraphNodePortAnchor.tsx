"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { graphEditorNodePortRowHeight } from "../../../node-metrics";
import {
  formatGraphNodePortKind,
  getGraphNodePortColor,
  getGraphNodePortConnectionDescription,
  getGraphNodePortConnectionDotClassName,
  getGraphNodePortTypeLabel,
  type GraphNodeData,
  type GraphNodePort,
  type GraphNodePortConnectionTarget,
} from "../index-core";

/**
 * One compact, single-line port row (#47): the connection anchor sits on the node's outer edge,
 * the label is the primary text, and type, badge and required state are one line of secondary
 * metadata toward the node's center. The row's height is `graphEditorNodePortRowHeight`, the
 * same value every geometry helper uses, and nothing inside the row moves the anchor.
 *
 * The whole row is the port button's hit target (through its `::after` box), and the button's
 * `::before` box extends the target past the node edge around the anchor dot.
 */
export function GraphNodePortAnchor({
  rowHeight = graphEditorNodePortRowHeight,
  direction,
  node,
  port,
  disabled,
  onClick,
  onPointerUp,
  onPointerDown,
  getAriaLabel,
  connectionTarget,
}: {
  rowHeight?: number;
  direction: "input" | "output";
  node: GraphNodeData;
  port?: GraphNodePort;
  disabled: boolean;
  /** The port's state in the connection gesture in progress (#49). */
  connectionTarget?: GraphNodePortConnectionTarget;
  onClick?: (port: GraphNodePort, node: GraphNodeData) => void;
  onPointerUp?: (
    port: GraphNodePort,
    node: GraphNodeData,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
  onPointerDown?: (
    port: GraphNodePort,
    node: GraphNodeData,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
  getAriaLabel?: (port: GraphNodePort, node: GraphNodeData) => string;
}) {
  const isInput = direction === "input";
  const descriptionId = React.useId();

  if (!port) {
    return (
      <div
        data-slot="workflow-node-port"
        data-port-direction={direction}
        className={cn(
          "flex min-h-0 shrink-0 items-center text-xs text-muted-foreground",
          isInput ? "pl-3" : "justify-end pr-3",
        )}
        style={{ height: rowHeight }}
      >
        none
      </div>
    );
  }

  const color = getGraphNodePortColor(port);
  const typeLabel = getGraphNodePortTypeLabel(port);
  const typeText = typeLabel ? formatGraphNodePortKind(typeLabel) : undefined;
  // Keep the full accessible description, even when the visible label already names the type.
  const metadata = [typeText, port.badge]
    .filter((text) => text && text.toLowerCase() !== port.label?.toLowerCase())
    .join(" · ");
  const description = [
    typeText,
    port.badge,
    port.required ? "required" : undefined,
    port.description,
    getGraphNodePortConnectionDescription(connectionTarget),
  ]
    .filter(Boolean)
    .join(", ");
  const connectionState = connectionTarget?.state;

  return (
    <div
      data-slot="workflow-node-port-frame"
      data-port-direction={direction}
      data-required={port.required ? "true" : undefined}
      data-connection-target={connectionState}
      className={cn(
        "relative flex min-w-0 shrink-0 items-center gap-1.5 rounded-sm",
        "has-[button:enabled]:hover:bg-muted",
        connectionState === "compatible" && "bg-primary/10",
        isInput ? "flex-row" : "flex-row-reverse",
      )}
      style={{ height: rowHeight }}
    >
      <button
        type="button"
        data-slot="workflow-node-port"
        data-port-direction={direction}
        data-port-id={port.id}
        disabled={disabled || !(onClick || onPointerUp || onPointerDown)}
        aria-label={getAriaLabel?.(port, node) ?? `${node.label} ${port.label}`}
        aria-describedby={description ? descriptionId : undefined}
        title={description ? `${port.label} (${description})` : port.label}
        className={cn(
          // `static`, so the anchor dot and the `::before`/`::after` hit boxes are positioned
          // against the row frame rather than against the label.
          "static flex h-full min-w-0 flex-initial items-center text-left outline-none",
          "after:absolute after:-inset-y-px after:inset-x-0 after:rounded-sm after:content-['']",
          "focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring",
          "before:absolute before:inset-y-0 before:w-3 before:content-['']",
          "disabled:pointer-events-none disabled:opacity-60",
          isInput
            ? "pl-3 pr-1 before:right-full"
            : "flex-row-reverse pl-1 pr-3 text-right before:left-full",
        )}
        onClick={(event) => {
          event.stopPropagation();
          onClick?.(port, node);
        }}
        onPointerDown={(event) => {
          event.stopPropagation();
          onPointerDown?.(port, node, event);
        }}
        onPointerUp={(event) => {
          event.stopPropagation();
          onPointerUp?.(port, node, event);
        }}
      >
        <span
          data-slot="workflow-node-port-dot"
          className={cn(
            "absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-card shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_18%,transparent)]",
            isInput ? "-left-1.5" : "-right-1.5",
            getGraphNodePortConnectionDotClassName(connectionState),
          )}
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <span
          data-slot="workflow-node-port-label"
          className={cn(
            "min-w-0 truncate text-xs font-medium leading-4",
            connectionState === "incompatible" ? "text-muted-foreground" : "text-card-foreground",
          )}
        >
          {port.label}
        </span>
      </button>
      {/* Metadata sits outside the button, so the button's accessible name stays its visible
          label (axe label-content-name-mismatch); `aria-describedby` reads it to assistive
          technology instead. Pointer events pass through to the button's hit box. */}
      {metadata || port.required ? (
        <span
          data-slot="workflow-node-port-meta"
          aria-hidden="true"
          className={cn(
            "pointer-events-none flex min-w-0 max-w-[55%] shrink-0 items-center gap-1 text-[10px] leading-4 text-muted-foreground",
            isInput ? "pr-1" : "flex-row-reverse pl-1",
          )}
        >
          {metadata ? (
            <span data-slot="workflow-node-port-type" className="min-w-0 truncate">
              {metadata}
            </span>
          ) : null}
          {port.required ? (
            <span
              data-slot="workflow-node-port-required"
              className="shrink-0 font-semibold text-card-foreground"
            >
              *
            </span>
          ) : null}
        </span>
      ) : null}
      {description ? (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      ) : null}
    </div>
  );
}
