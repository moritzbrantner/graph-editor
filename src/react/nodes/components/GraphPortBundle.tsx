"use client";

import * as React from "react";

import {
  graphConnectionDragEnterEvent,
  graphConnectionDragHoverAttribute,
  graphConnectionDragLeaveEvent,
} from "../../connection-drag-hover";

/** Keep the picker inside its node for canvas hit testing, but above the zoomed canvas for legibility. */
export function GraphPortBundle({
  label,
  count,
  input,
  top,
  children,
}: {
  label: string;
  count: number;
  input: boolean;
  top: number;
  children: React.ReactNode;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  // Allow diagonal travel from the small anchor into the wider picker.
  const dismiss = React.useRef<number | undefined>(undefined);
  const cancelDismiss = () => window.clearTimeout(dismiss.current);
  React.useEffect(() => cancelDismiss, []);
  // Hover opens the picker without moving focus. Handle Escape before canvas shortcuts.
  React.useEffect(() => {
    if (!open) return;
    const list = panel.current!;
    const dismissPicker = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !list.matches(":popover-open")) return;
      event.stopPropagation();
      event.preventDefault();
      const restore = list.contains(document.activeElement);
      list.hidePopover();
      if (restore) trigger.current?.focus();
    };
    document.addEventListener("keydown", dismissPicker, true);
    return () => document.removeEventListener("keydown", dismissPicker, true);
  }, [open]);
  // A connection drag holds the pointer, so its hover arrives from the canvas instead of
  // `pointerenter`/`pointerleave`: passing over the bundle opens the list of drop targets.
  React.useEffect(() => {
    const element = root.current!;
    const enter = () => show();
    const leave = () => scheduleDismiss(element);
    element.addEventListener(graphConnectionDragEnterEvent, enter);
    element.addEventListener(graphConnectionDragLeaveEvent, leave);
    return () => {
      element.removeEventListener(graphConnectionDragEnterEvent, enter);
      element.removeEventListener(graphConnectionDragLeaveEvent, leave);
    };
  });
  function scheduleDismiss(element: HTMLElement) {
    if (!element.contains(document.activeElement))
      dismiss.current = window.setTimeout(() => panel.current?.hidePopover(), 250);
  }
  function show() {
    cancelDismiss();
    const list = panel.current!;
    if (list.matches(":popover-open")) return;
    const rect = trigger.current!.getBoundingClientRect();
    list.showPopover();
    const x = input ? rect.left : rect.right - list.offsetWidth;
    const y =
      rect.bottom + list.offsetHeight <= window.innerHeight
        ? rect.bottom
        : rect.top - list.offsetHeight;
    list.style.left = Math.max(0, Math.min(x, window.innerWidth - list.offsetWidth)) + "px";
    list.style.top = Math.max(0, y) + "px";
    setOpen(true);
  }
  return (
    <div
      ref={root}
      data-graph-node-drag="none"
      {...{ [graphConnectionDragHoverAttribute]: "" }}
      onPointerEnter={cancelDismiss}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") scheduleDismiss(event.currentTarget);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) panel.current?.hidePopover();
      }}
    >
      <button
        type="button"
        ref={trigger}
        data-slot="graph-port-bundle"
        data-port-direction={input ? "input" : "output"}
        aria-label={label}
        title={label}
        aria-controls={id}
        aria-expanded={open}
        className="pointer-events-auto absolute z-10 flex h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded-full border border-card bg-foreground px-1 text-xs font-medium text-background"
        style={{
          top,
          [input ? "left" : "right"]: -1,
          transform: input ? "translateX(-50%)" : "translateX(50%)",
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") show();
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          show();
          if (event.detail === 0)
            panel.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus();
        }}
      >
        {count}
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        role="group"
        aria-label={label}
        onToggle={(event) => setOpen(event.newState === "open")}
        className="pointer-events-auto fixed inset-auto m-0 w-max max-h-[45vh] max-w-[90vw] overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg"
        onWheel={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
