"use client";

import { formatEditorShortcutLabel } from "@moenarch/editor-core/hotkeys";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  Separator,
  cn,
} from "@moritzbrantner/ui";
import {
  ArrowLeftFromLineIcon,
  ArrowRightFromLineIcon,
  EllipsisIcon,
  Maximize2Icon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
  StickyNoteIcon,
  Trash2Icon,
  WorkflowIcon,
} from "lucide-react";
import * as React from "react";

import { toAriaKeyShortcuts } from "../../aria-key-shortcuts";
import {
  toolbarOverflowTriggerId,
  useToolbarOverflow,
  type ToolbarOverflowItem,
} from "../../toolbar-overflow";
import type { GraphCanvasToolbarProps } from "../types";
import { type GraphCanvasDetailLevel } from "../semantic-zoom";

/** How the toolbar names each semantic zoom level (#160). */
const graphCanvasDetailLevelLabels: Record<GraphCanvasDetailLevel, string> = {
  overview: "Overview",
  labels: "Labels and ports",
  full: "Full detail",
};

/**
 * A toolbar action that collapses into the overflow menu when the row runs out of width (#224).
 * Actions of one `group` sit together, with a separator before each group.
 */
type GraphCanvasToolbarAction = {
  id: string;
  group: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  /** A toggle's state: `aria-pressed` inline, a checked item in the menu. */
  pressed?: boolean;
  /** `aria-keyshortcuts` of the inline button or menu item. */
  keyShortcuts?: string;
  /** The shortcut hint shown in the menu. */
  shortcutHint?: string;
  destructive?: boolean;
};

const detailLevelItemId = "detail-level";
/** The key `useGraphCanvasKeyboard` opens the finder with. */
const findNodeHotkey = "Mod+F";

/**
 * The canvas's single-row toolbar (#224): the title and the zoom controls always show; the other
 * actions collapse, last first, into a "More actions" menu when the row runs out of width, and the
 * detail level text then hides from view (it stays announced). Its height never depends on the
 * width or on the selection, so the canvas below never moves. When even the collapsed row is too
 * wide, it scrolls horizontally.
 */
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
  const rootRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const actions: GraphCanvasToolbarAction[] = [];
  if (onFindNode) {
    actions.push({
      id: "find-node",
      group: "navigate",
      label: "Find node",
      icon: <SearchIcon />,
      onSelect: onFindNode,
      keyShortcuts: toAriaKeyShortcuts([findNodeHotkey]),
      shortcutHint: formatEditorShortcutLabel(findNodeHotkey),
    });
  }
  if (onTraceDependencies) {
    for (const [direction, label, icon] of [
      ["upstream", "Trace upstream", <ArrowLeftFromLineIcon key="icon" />],
      ["downstream", "Trace downstream", <ArrowRightFromLineIcon key="icon" />],
    ] as const) {
      // A pressed trace button clears its trace even after the selection moved on (#161).
      const pressed = dependencyTraceDirection === direction;
      actions.push({
        id: `trace-${direction}`,
        group: "navigate",
        label,
        icon,
        pressed,
        disabled: !pressed && !canTraceDependencies,
        onSelect: () => onTraceDependencies(pressed ? null : direction),
      });
    }
  }
  if (onAddAnnotation) {
    actions.push({
      id: "add-note",
      group: "edit",
      label: "Add note",
      icon: <StickyNoteIcon />,
      disabled: readOnly,
      onSelect: onAddAnnotation,
    });
  }
  actions.push({
    id: "delete-selection",
    group: "edit",
    label: "Delete selected",
    icon: <Trash2Icon />,
    disabled: readOnly || !selectedLabel,
    destructive: true,
    onSelect: () => onDeleteSelection?.(),
  });

  // Priority order: actions collapse from the last; the detail level text goes before any action.
  const overflowItems: ToolbarOverflowItem[] = [
    ...actions.map((action) => ({ id: action.id, menu: true })),
    ...(detailLevel ? [{ id: detailLevelItemId, menu: false }] : []),
  ];
  const plan = useToolbarOverflow({
    items: overflowItems,
    rootRef,
    measureRef,
    getReservedWidth: getGraphCanvasToolbarReservedWidth,
  });
  const inlineCount = plan?.inline ?? overflowItems.length;
  const inlineIds = new Set(overflowItems.slice(0, inlineCount).map((item) => item.id));
  const inlineActions = actions.filter((action) => inlineIds.has(action.id));
  const menuActions = actions.filter((action) => !inlineIds.has(action.id));
  const showDetailLevel = inlineIds.has(detailLevelItemId);

  // A menu action runs once the menu has closed and focus is back on its trigger, so an action
  // that moves focus (the node finder, a new note's editor) returns it to the trigger later.
  const runFromMenu = (action: GraphCanvasToolbarAction) => {
    window.setTimeout(() => {
      triggerRef.current?.focus({ preventScroll: true });
      action.onSelect();
    }, 0);
  };

  const detailLevelText = detailLevel ? graphCanvasDetailLevelLabels[detailLevel] : null;

  return (
    <div
      ref={rootRef}
      data-slot="workflow-builder-toolbar"
      data-overflow={plan?.overflow ? "menu" : undefined}
      role="toolbar"
      aria-label="Workflow builder controls"
      className={cn(
        "relative flex flex-nowrap items-center gap-2",
        plan && !plan.fits && "overflow-x-auto overscroll-x-contain",
        className,
      )}
      {...props}
    >
      <div
        data-toolbar-overflow-reserve=""
        className="flex shrink-0 items-center gap-2 text-sm font-medium"
      >
        <WorkflowIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="max-w-48 truncate">{toolbarLabel}</span>
      </div>
      {/* Takes the free width, so the selection never changes what fits (#224). */}
      <div className="flex min-w-0 flex-1 items-center">
        {selectedLabel ? (
          <Badge
            variant="secondary"
            title={selectedLabel}
            className="max-w-full min-w-0 shrink justify-start"
          >
            <span className="truncate">{selectedLabel}</span>
          </Badge>
        ) : null}
      </div>
      {detailLevel ? (
        // Announced politely: the level changes only when the zoom crosses a threshold.
        <span
          data-slot="workflow-builder-detail-level"
          data-detail-level={detailLevel}
          role="status"
          aria-live="polite"
          className={cn(
            "shrink-0 text-xs whitespace-nowrap text-muted-foreground",
            !showDetailLevel && "sr-only",
          )}
        >
          {detailLevelText}
        </span>
      ) : null}
      <div
        data-slot="workflow-builder-zoom-controls"
        data-toolbar-overflow-reserve=""
        className="flex shrink-0 items-center gap-2"
      >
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
      </div>
      {inlineActions.map((action, index) => (
        <GraphCanvasToolbarInlineAction
          key={action.id}
          action={action}
          separated={action.group !== (actions[index - 1]?.group ?? null)}
        />
      ))}
      {plan?.overflow ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              ref={triggerRef}
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="More actions"
              data-slot="workflow-builder-toolbar-overflow"
              className="shrink-0"
            >
              <EllipsisIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            data-slot="workflow-builder-toolbar-menu"
            align="end"
            sideOffset={4}
            className="min-w-48"
            // Portaled but inside the canvas's React tree: its keys (Delete, Escape, arrows) are
            // the menu's, never canvas shortcuts or a wrapping host's (#214).
            onKeyDown={(event) => event.stopPropagation()}
            onCloseAutoFocus={(event) => {
              // An action that moved focus (the finder, a note editor) keeps it.
              const active = document.activeElement;
              if (active && active !== document.body && active !== triggerRef.current) {
                event.preventDefault();
              }
            }}
          >
            {menuActions.map((action, index) => {
              const separated = index > 0 && action.group !== menuActions[index - 1]!.group;
              const content = (
                <>
                  {action.icon}
                  {action.label}
                  {action.shortcutHint ? (
                    <DropdownMenuShortcut aria-hidden="true">
                      {action.shortcutHint}
                    </DropdownMenuShortcut>
                  ) : null}
                </>
              );
              return (
                <React.Fragment key={action.id}>
                  {separated ? <DropdownMenuSeparator /> : null}
                  {action.pressed === undefined ? (
                    <DropdownMenuItem
                      data-item-id={action.id}
                      aria-keyshortcuts={action.keyShortcuts}
                      disabled={action.disabled}
                      variant={action.destructive ? "destructive" : "default"}
                      onSelect={() => runFromMenu(action)}
                    >
                      {content}
                    </DropdownMenuItem>
                  ) : (
                    // A toggle shows its state as a check mark, not only a color (#190).
                    <DropdownMenuCheckboxItem
                      data-item-id={action.id}
                      disabled={action.disabled}
                      checked={action.pressed}
                      onSelect={() => runFromMenu(action)}
                    >
                      {content}
                    </DropdownMenuCheckboxItem>
                  )}
                </React.Fragment>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {/* What every collapsible item would take inline, measured off-screen. Inert and hidden, so
          it is never focused, announced or matched as the real controls. */}
      <div
        ref={measureRef}
        aria-hidden="true"
        inert
        className="pointer-events-none invisible absolute top-0 left-0 flex h-0 w-0 items-center gap-2 overflow-hidden"
      >
        {actions.map((action, index) => (
          <GraphCanvasToolbarInlineAction
            key={action.id}
            action={action}
            separated={action.group !== (actions[index - 1]?.group ?? null)}
            measure
          />
        ))}
        {detailLevelText ? (
          <span
            data-toolbar-overflow-measure={detailLevelItemId}
            className="shrink-0 text-xs whitespace-nowrap"
          >
            {detailLevelText}
          </span>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          tabIndex={-1}
          data-toolbar-overflow-measure={toolbarOverflowTriggerId}
          className="shrink-0"
        >
          <EllipsisIcon />
        </Button>
      </div>
    </div>
  );
}

/** The title and the zoom controls never collapse; the empty selection slot keeps one gap. */
function getGraphCanvasToolbarReservedWidth(root: HTMLElement) {
  const gap = Number.parseFloat(getComputedStyle(root).columnGap) || 0;
  const reserved = Array.from(
    root.querySelectorAll<HTMLElement>(":scope > [data-toolbar-overflow-reserve]"),
  );
  return (
    reserved.reduce((width, element) => width + element.getBoundingClientRect().width, 0) +
    // One gap after the title, one after the selection slot.
    gap * reserved.length
  );
}

function GraphCanvasToolbarInlineAction({
  action,
  separated,
  measure = false,
}: {
  action: GraphCanvasToolbarAction;
  separated: boolean;
  measure?: boolean;
}) {
  return (
    <span
      data-toolbar-overflow-measure={measure ? action.id : undefined}
      className="flex shrink-0 items-center gap-2"
    >
      {separated ? <Separator orientation="vertical" className="h-6" /> : null}
      <Button
        type="button"
        variant={action.pressed ? "secondary" : "outline"}
        size="icon-sm"
        aria-label={measure ? undefined : action.label}
        aria-pressed={measure ? undefined : action.pressed}
        aria-keyshortcuts={measure ? undefined : action.keyShortcuts}
        tabIndex={measure ? -1 : undefined}
        disabled={action.disabled}
        // A pressed toggle also shows a bar under its icon, not only a color (#190).
        className={cn(
          "relative",
          action.pressed &&
            "after:absolute after:inset-x-2 after:bottom-1 after:h-0.5 after:rounded-full after:bg-current",
        )}
        onClick={measure ? undefined : action.onSelect}
      >
        {action.icon}
      </Button>
    </span>
  );
}
