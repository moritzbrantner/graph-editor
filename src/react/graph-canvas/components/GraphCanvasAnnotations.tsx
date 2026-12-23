"use client";

import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@moritzbrantner/ui";

import { LinkIcon, PencilIcon, StickyNoteIcon, UnlinkIcon, XIcon } from "lucide-react";

import * as React from "react";

import {
  getGraphEditorAnnotationTitle,
  type GraphEditorAnnotation,
  type GraphEditorAnnotationChange,
  graphEditorAnnotationMinSize,
  type GraphEditorAnnotationTarget,
} from "../../../core";
import {
  type GraphCanvasAnnotationAttachCandidate,
  graphCanvasAnnotationIconSize,
  graphCanvasAnnotationKeyboardStep,
} from "../annotations";
import { useGraphCanvasInteractionSelector } from "../hooks/useGraphCanvasInteractionSelector";
import { graphCanvasOverlayAttribute } from "../input-targets";
import type {
  GraphCanvasAnnotationDrag,
  GraphCanvasInteractionController,
} from "../interaction-controller";
import { getGraphCanvasKeyboardDirection, getGraphCanvasKeyboardNudgeDelta } from "../keyboard";

const selectAnnotationDrag = (controller: GraphCanvasInteractionController) =>
  controller.getState().annotation.drag;

export type GraphCanvasAnnotationLayerProps = {
  controller: GraphCanvasInteractionController;
  /** The notes to draw (already culled). */
  annotations: readonly GraphEditorAnnotation[];
  editable: boolean;
  /** Below the `labels` detail level notes draw as icons (#160). */
  iconOnly: boolean;
  editingId: string | null;
  zIndex: number;
  /** Faded notes, such as those off an active dependency trace. */
  isDimmed?: (annotation: GraphEditorAnnotation) => boolean;
  describeTarget: (target: GraphEditorAnnotationTarget) => string | undefined;
  getAttachCandidates: (
    annotation: GraphEditorAnnotation,
  ) => GraphCanvasAnnotationAttachCandidate[];
  onEditingChange: (annotationId: string | null) => void;
  onFocusChange: (annotationId: string | null) => void;
  onPointerDown: (
    annotation: GraphEditorAnnotation,
    mode: GraphCanvasAnnotationDrag["mode"],
    event: React.PointerEvent<HTMLElement>,
  ) => void;
  onChange: (change: GraphEditorAnnotationChange) => boolean;
  onRemove: (annotation: GraphEditorAnnotation) => void;
};

/**
 * Canvas notes (#218). The layer owns the note-drag subscription, so moving or resizing a note
 * rerenders this layer alone; the canvas owns the gesture itself through its interaction
 * controller.
 */
export function GraphCanvasAnnotationLayer({
  controller,
  annotations,
  ...props
}: GraphCanvasAnnotationLayerProps) {
  const drag = useGraphCanvasInteractionSelector(controller, "annotation", selectAnnotationDrag);
  return (
    <>
      {annotations.map((annotation) => {
        const dragged = drag?.annotationId === annotation.id && drag.moved ? drag : null;
        return (
          <GraphCanvasAnnotation
            key={annotation.id}
            annotation={annotation}
            rect={dragged ? dragged.rect : annotation}
            dragging={dragged?.mode ?? null}
            {...props}
          />
        );
      })}
    </>
  );
}

function GraphCanvasAnnotation({
  annotation,
  rect,
  dragging,
  editable,
  iconOnly,
  editingId,
  zIndex,
  isDimmed,
  describeTarget,
  getAttachCandidates,
  onEditingChange,
  onFocusChange,
  onPointerDown,
  onChange,
  onRemove,
}: Omit<GraphCanvasAnnotationLayerProps, "controller" | "annotations"> & {
  annotation: GraphEditorAnnotation;
  rect: { x: number; y: number; width: number; height: number };
  dragging: GraphCanvasAnnotationDrag["mode"] | null;
}) {
  const editing = editable && editingId === annotation.id;
  const compact = iconOnly && !editing;
  const title = getGraphEditorAnnotationTitle(annotation);
  const targetLabel = annotation.attachedTo ? describeTarget(annotation.attachedTo) : undefined;
  const bodyRef = React.useRef<HTMLDivElement>(null);
  // The full note is named by its visible text (and "on <target>"); the icon, which shows no text,
  // is named by the note's first line.
  const iconLabel = `Note: ${title || "empty"}${targetLabel ? `, on ${targetLabel}` : ""}`;
  const description = editable
    ? "Enter edits the text. Arrow keys move the note, Shift with arrow keys resizes it, and Delete removes it."
    : undefined;

  const focusBody = () => bodyRef.current?.focus({ preventScroll: true });

  const handleBodyKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!editable || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      event.stopPropagation();
      onEditingChange(annotation.id);
      return;
    }
    const direction = getGraphCanvasKeyboardDirection(event.key);
    if (direction) {
      event.preventDefault();
      event.stopPropagation();
      const delta = getGraphCanvasKeyboardNudgeDelta(
        direction,
        event.altKey ? 1 : graphCanvasAnnotationKeyboardStep,
      );
      onChange(
        event.shiftKey
          ? {
              type: "resize",
              annotationId: annotation.id,
              width: Math.max(graphEditorAnnotationMinSize.width, annotation.width + delta.x),
              height: Math.max(graphEditorAnnotationMinSize.height, annotation.height + delta.y),
            }
          : {
              type: "move",
              annotationId: annotation.id,
              x: annotation.x + delta.x,
              y: annotation.y + delta.y,
            },
      );
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      event.stopPropagation();
      onRemove(annotation);
    }
  };

  const width = compact ? graphCanvasAnnotationIconSize : rect.width;
  const height = compact ? graphCanvasAnnotationIconSize : rect.height;

  return (
    <div
      data-slot="workflow-builder-annotation"
      data-annotation-id={annotation.id}
      data-x={rect.x}
      data-y={rect.y}
      data-width={rect.width}
      data-height={rect.height}
      data-attached-to={
        annotation.attachedTo
          ? `${annotation.attachedTo.type}:${annotation.attachedTo.id}`
          : undefined
      }
      data-detail={compact ? "icon" : "full"}
      data-editing={editing ? "true" : undefined}
      data-dragging={dragging ?? undefined}
      data-dependency-trace={isDimmed?.(annotation) ? "dimmed" : undefined}
      className={cn("group absolute", isDimmed?.(annotation) && "opacity-30")}
      style={{ left: rect.x, top: rect.y, width, height, zIndex }}
      onFocus={() => onFocusChange(annotation.id)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onFocusChange(null);
        }
      }}
    >
      {editing ? (
        <GraphCanvasAnnotationEditor
          annotation={annotation}
          onCommit={(text, refocus) => {
            onChange({ type: "edit", annotationId: annotation.id, text });
            onEditingChange(null);
            if (refocus) {
              requestAnimationFrame(focusBody);
            }
          }}
          onCancel={() => {
            onEditingChange(null);
            requestAnimationFrame(focusBody);
          }}
        />
      ) : (
        <div
          ref={bodyRef}
          data-slot="workflow-builder-annotation-body"
          role="button"
          tabIndex={0}
          aria-roledescription="note"
          aria-label={compact ? iconLabel : undefined}
          aria-description={description}
          className={cn(
            "size-full overflow-hidden rounded-md border border-border bg-card text-card-foreground shadow-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-ring",
            editable ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-default",
            dragging && "ring-2 ring-primary",
            compact ? "flex items-center justify-center" : "flex flex-col gap-1 p-2",
          )}
          onPointerDown={(event) => {
            event.stopPropagation();
            event.currentTarget.focus({ preventScroll: true });
            if (!editable || (event.button !== 0 && event.button !== undefined)) {
              return;
            }
            onPointerDown(annotation, "move", event);
          }}
          onDoubleClick={(event) => {
            if (editable) {
              event.stopPropagation();
              onEditingChange(annotation.id);
            }
          }}
          onKeyDown={handleBodyKeyDown}
        >
          {compact ? (
            <StickyNoteIcon aria-hidden="true" className="size-6 text-muted-foreground" />
          ) : (
            <>
              <p
                data-slot="workflow-builder-annotation-text"
                className={cn(
                  "min-h-0 flex-1 overflow-hidden text-sm leading-5 break-words whitespace-pre-wrap",
                  !annotation.text.trim() && "text-muted-foreground italic",
                )}
              >
                {annotation.text.trim() ? annotation.text : "Empty note"}
              </p>
              {targetLabel ? (
                <span
                  data-slot="workflow-builder-annotation-target"
                  className="flex shrink-0 items-center gap-1 truncate text-xs text-muted-foreground"
                >
                  <LinkIcon aria-hidden="true" className="size-3 shrink-0" />
                  <span className="truncate">on {targetLabel}</span>
                </span>
              ) : null}
            </>
          )}
        </div>
      )}
      {editable && !compact && !editing ? (
        <>
          <div
            data-slot="workflow-builder-annotation-controls"
            className="pointer-events-none absolute right-0 bottom-full mb-1 flex gap-1 opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 motion-safe:transition-opacity"
          >
            <GraphCanvasAnnotationControl
              slot="workflow-builder-annotation-edit"
              label="Edit note"
              onClick={() => onEditingChange(annotation.id)}
            >
              <PencilIcon className="size-3.5" aria-hidden="true" />
            </GraphCanvasAnnotationControl>
            <GraphCanvasAnnotationAttachMenu
              annotation={annotation}
              targetLabel={targetLabel}
              getAttachCandidates={getAttachCandidates}
              onChange={onChange}
              restoreFocus={focusBody}
            />
            <GraphCanvasAnnotationControl
              slot="workflow-builder-annotation-remove"
              label="Delete note"
              destructive
              onClick={() => onRemove(annotation)}
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </GraphCanvasAnnotationControl>
          </div>
          <span
            data-slot="workflow-builder-annotation-resize"
            aria-hidden="true"
            className="absolute -right-2 -bottom-2 size-6 cursor-nwse-resize touch-none rounded-full"
            onPointerDown={(event) => {
              event.stopPropagation();
              if (event.button !== 0 && event.button !== undefined) {
                return;
              }
              focusBody();
              onPointerDown(annotation, "resize", event);
            }}
          >
            <span className="absolute right-2 bottom-2 size-2.5 rounded-sm border-r-2 border-b-2 border-muted-foreground" />
          </span>
        </>
      ) : null}
    </div>
  );
}

const GraphCanvasAnnotationControl = React.forwardRef<
  HTMLButtonElement,
  {
    slot: string;
    label: string;
    destructive?: boolean;
    children: React.ReactNode;
  } & Omit<React.ComponentProps<"button">, "ref">
>(function GraphCanvasAnnotationControl(
  { slot, label, destructive, children, onClick, ...props },
  ref,
) {
  return (
    <button
      {...props}
      ref={ref}
      type="button"
      data-slot={slot}
      aria-label={label}
      title={label}
      className={cn(
        "flex size-7 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        destructive && "hover:text-destructive",
        props.className,
      )}
      onPointerDown={(event) => {
        event.stopPropagation();
        props.onPointerDown?.(event);
      }}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
    >
      {children}
    </button>
  );
});

/**
 * "Attach to": the nearest nodes and groups, and "Detach" for an attached note. The menu is
 * portaled, so presses in it are overlay presses (#214) and never canvas gestures.
 */
function GraphCanvasAnnotationAttachMenu({
  annotation,
  targetLabel,
  getAttachCandidates,
  onChange,
  restoreFocus,
}: {
  annotation: GraphEditorAnnotation;
  targetLabel: string | undefined;
  getAttachCandidates: (
    annotation: GraphEditorAnnotation,
  ) => GraphCanvasAnnotationAttachCandidate[];
  onChange: (change: GraphEditorAnnotationChange) => boolean;
  restoreFocus: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <GraphCanvasAnnotationControl
          slot="workflow-builder-annotation-attach"
          label={annotation.attachedTo ? "Change note attachment" : "Attach note"}
        >
          <LinkIcon className="size-3.5" aria-hidden="true" />
        </GraphCanvasAnnotationControl>
      </DropdownMenuTrigger>
      {open ? (
        <DropdownMenuContent
          data-slot="workflow-builder-annotation-attach-menu"
          data-annotation-id={annotation.id}
          align="end"
          sideOffset={4}
          className="max-w-72 min-w-52"
          aria-label="Attach note"
          onKeyDown={(event) => event.stopPropagation()}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          {annotation.attachedTo ? (
            <>
              <DropdownMenuItem
                data-slot="workflow-builder-annotation-detach"
                onSelect={() =>
                  onChange({ type: "attach", annotationId: annotation.id, target: null })
                }
              >
                <UnlinkIcon aria-hidden="true" />
                <span className="truncate">Detach{targetLabel ? ` from ${targetLabel}` : ""}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuLabel>Attach to</DropdownMenuLabel>
          <GraphCanvasAnnotationAttachItems
            annotation={annotation}
            getAttachCandidates={getAttachCandidates}
            onChange={onChange}
          />
        </DropdownMenuContent>
      ) : null}
    </DropdownMenu>
  );
}

function GraphCanvasAnnotationAttachItems({
  annotation,
  getAttachCandidates,
  onChange,
}: {
  annotation: GraphEditorAnnotation;
  getAttachCandidates: (
    annotation: GraphEditorAnnotation,
  ) => GraphCanvasAnnotationAttachCandidate[];
  onChange: (change: GraphEditorAnnotationChange) => boolean;
}) {
  // Computed only while the menu is open.
  const candidates = getAttachCandidates(annotation);
  if (candidates.length === 0) {
    return <DropdownMenuItem disabled>No nodes or groups</DropdownMenuItem>;
  }
  return (
    <>
      {candidates.map((candidate) => (
        <DropdownMenuItem
          key={`${candidate.target.type}:${candidate.target.id}`}
          data-slot="workflow-builder-annotation-attach-target"
          data-target={`${candidate.target.type}:${candidate.target.id}`}
          onSelect={() =>
            onChange({ type: "attach", annotationId: annotation.id, target: candidate.target })
          }
        >
          <span className="truncate">{candidate.label}</span>
          <span className="ml-auto pl-2 text-xs text-muted-foreground">
            {candidate.target.type === "group" ? "Group" : "Node"}
          </span>
        </DropdownMenuItem>
      ))}
    </>
  );
}

/**
 * The note's plain-text editor: an in-place overlay (#214, #218), so presses, wheels and keys in
 * it never start or reach a canvas gesture or shortcut. Leaving the field or Ctrl/Cmd+Enter saves
 * the text as one edit; Escape discards it.
 */
function GraphCanvasAnnotationEditor({
  annotation,
  onCommit,
  onCancel,
}: {
  annotation: GraphEditorAnnotation;
  onCommit: (text: string, refocus: boolean) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = React.useState(annotation.text);
  const doneRef = React.useRef(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  React.useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    }
  }, []);
  const finish = (save: boolean, refocus: boolean) => {
    if (doneRef.current) {
      return;
    }
    doneRef.current = true;
    if (save) {
      onCommit(draft, refocus);
    } else {
      onCancel();
    }
  };
  return (
    <textarea
      ref={textareaRef}
      data-slot="workflow-builder-annotation-editor"
      {...{ [graphCanvasOverlayAttribute]: "" }}
      aria-label="Note text"
      aria-description="Ctrl or Cmd with Enter saves, Escape discards."
      value={draft}
      placeholder="Write a note"
      spellCheck
      className="size-full resize-none rounded-md border border-ring bg-card p-2 text-sm leading-5 text-card-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onChange={(event) => setDraft(event.currentTarget.value)}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish(false, true);
          return;
        }
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          event.stopPropagation();
          finish(true, true);
        }
      }}
      onBlur={() => finish(true, false)}
    />
  );
}
