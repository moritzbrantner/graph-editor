"use client";

import { Badge, Button, Separator, cn } from "@moritzbrantner/ui";
import {
  ArrowLeftFromLineIcon,
  ArrowRightFromLineIcon,
  Maximize2Icon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
  StickyNoteIcon,
  Trash2Icon,
  WorkflowIcon,
} from "lucide-react";
import type * as React from "react";

import { type GraphCanvasToolbarProps } from "../index-core";
import { type GraphCanvasDetailLevel } from "../semantic-zoom";

/** How the toolbar names each semantic zoom level (#160). */
const graphCanvasDetailLevelLabels: Record<GraphCanvasDetailLevel, string> = {
  overview: "Overview",
  labels: "Labels and ports",
  full: "Full detail",
};

export function GraphCanvasToolbar({
  zoom,
  minZoom = 0.5,
  maxZoom = 1.75,
  detailLevel,
  readOnly,
  selectedLabel,
  toolbarLabel = "Workflow",
  onZoomChange,
  onFitView,
  onDeleteSelection,
  onFindNode,
  dependencyTraceDirection,
  onTraceDependencies,
  canTraceDependencies = false,
  onAddAnnotation,
  className,
  ...props
}: GraphCanvasToolbarProps) {
  const traceButton = (
    direction: "upstream" | "downstream",
    label: string,
    icon: React.ReactNode,
  ) => {
    const pressed = dependencyTraceDirection === direction;
    return (
      <Button
        type="button"
        variant={pressed ? "secondary" : "outline"}
        size="icon-sm"
        aria-label={label}
        aria-pressed={pressed}
        disabled={!pressed && !canTraceDependencies}
        onClick={() => onTraceDependencies?.(pressed ? null : direction)}
      >
        {icon}
      </Button>
    );
  };
  return (
    <div
      data-slot="workflow-builder-toolbar"
      role="toolbar"
      aria-label="Workflow builder controls"
      className={cn("flex flex-wrap items-center justify-between gap-2", className)}
      {...props}
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <WorkflowIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        {toolbarLabel}
        {selectedLabel ? <Badge variant="secondary">{selectedLabel}</Badge> : null}
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Zoom out"
          disabled={zoom <= minZoom}
          onClick={() => onZoomChange?.(zoom - 0.1)}
        >
          <MinusIcon />
        </Button>
        <span className="min-w-12 text-center text-xs text-muted-foreground">
          {Math.round(zoom * 100)}%
        </span>
        {detailLevel ? (
          // Announced politely: the level changes only when the zoom crosses a threshold.
          <span
            data-slot="workflow-builder-detail-level"
            data-detail-level={detailLevel}
            role="status"
            aria-live="polite"
            className="text-xs whitespace-nowrap text-muted-foreground"
          >
            {graphCanvasDetailLevelLabels[detailLevel]}
          </span>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Zoom in"
          disabled={zoom >= maxZoom}
          onClick={() => onZoomChange?.(zoom + 0.1)}
        >
          <PlusIcon />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Fit view"
          onClick={onFitView}
        >
          <Maximize2Icon />
        </Button>
        {onFindNode || onTraceDependencies ? (
          <Separator orientation="vertical" className="h-6" />
        ) : null}
        {onFindNode ? (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Find node"
            aria-keyshortcuts="Control+F Meta+F"
            onClick={onFindNode}
          >
            <SearchIcon />
          </Button>
        ) : null}
        {onTraceDependencies ? (
          <>
            {traceButton("upstream", "Trace upstream", <ArrowLeftFromLineIcon />)}
            {traceButton("downstream", "Trace downstream", <ArrowRightFromLineIcon />)}
          </>
        ) : null}
        <Separator orientation="vertical" className="h-6" />
        {onAddAnnotation ? (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Add note"
            disabled={readOnly}
            onClick={onAddAnnotation}
          >
            <StickyNoteIcon />
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Delete selected"
          disabled={readOnly || !selectedLabel}
          onClick={onDeleteSelection}
        >
          <Trash2Icon />
        </Button>
      </div>
    </div>
  );
}
