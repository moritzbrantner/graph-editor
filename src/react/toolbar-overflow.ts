"use client";

import * as React from "react";

/**
 * A single-row toolbar that never wraps (#224): items that don't fit collapse into an overflow
 * menu, so the toolbar's height, and everything laid out below it, never depends on its width or
 * on what is selected.
 *
 * A toolbar lists its collapsible items in priority order: the last item collapses first. An item
 * with `menu: false` (a status text, for example) is hidden from view when collapsed rather than
 * moved into the menu; the overflow trigger only appears when an item that belongs in the menu has
 * collapsed. Content that never collapses (a title, the zoom controls) is the toolbar's `reserved`
 * width.
 *
 * Another toolbar reuses this by rendering its collapsible items twice: inline, and once more in
 * an inert, invisible measuring row whose children carry `data-toolbar-overflow-measure="<id>"`
 * (plus one for the trigger, `toolbarOverflowTriggerId`). See `GraphCanvasToolbar`.
 */
export type ToolbarOverflowItem = {
  id: string;
  /** Whether the item moves into the overflow menu when it collapses (false: it is only hidden). */
  menu: boolean;
};

export type ToolbarOverflowPlan = {
  /** How many leading items (in priority order) stay inline. */
  inline: number;
  /** Whether the overflow trigger is shown. */
  overflow: boolean;
  /** Whether the row fits; false when even the fully collapsed row is wider than the toolbar. */
  fits: boolean;
};

export const toolbarOverflowTriggerId = "toolbar-overflow-trigger";

/**
 * Picks how many items stay inline: the most that fit next to the reserved content, with the
 * overflow trigger counted whenever a collapsed item belongs in the menu. Every inline item and
 * the trigger take one `gap` before them.
 */
export function planToolbarOverflow({
  available,
  reserved,
  gap,
  items,
  triggerWidth,
}: {
  available: number;
  reserved: number;
  gap: number;
  items: readonly (ToolbarOverflowItem & { width: number })[];
  triggerWidth: number;
}): ToolbarOverflowPlan {
  // Not laid out (no layout engine, or a hidden toolbar): everything stays inline.
  if (!(available > 0)) {
    return { inline: items.length, overflow: false, fits: true };
  }
  for (let inline = items.length; inline >= 0; inline -= 1) {
    const overflow = items.slice(inline).some((item) => item.menu);
    let width = reserved + (overflow ? gap + triggerWidth : 0);
    for (let index = 0; index < inline; index += 1) {
      width += gap + items[index]!.width;
    }
    // Half a pixel of slack absorbs subpixel rounding between measurements.
    if (width <= available + 0.5) {
      return { inline, overflow, fits: true };
    }
  }
  return { inline: 0, overflow: items.some((item) => item.menu), fits: false };
}

const samePlan = (a: ToolbarOverflowPlan | null, b: ToolbarOverflowPlan | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.inline === b.inline &&
    a.overflow === b.overflow &&
    a.fits === b.fits);

/**
 * Measures a toolbar and plans its overflow (see `planToolbarOverflow`). `rootRef` is the
 * toolbar row (its content width is what is available, its `column-gap` the gap); `measureRef`
 * holds the measuring row; `getReservedWidth` returns the width of the content that never
 * collapses. The plan is `null` until measured, which renders every item inline. It updates
 * before paint whenever the toolbar, the measuring row or the reserved content resizes.
 */
export function useToolbarOverflow({
  items,
  rootRef,
  measureRef,
  getReservedWidth,
}: {
  items: readonly ToolbarOverflowItem[];
  rootRef: React.RefObject<HTMLElement | null>;
  measureRef: React.RefObject<HTMLElement | null>;
  getReservedWidth: (root: HTMLElement) => number;
}): ToolbarOverflowPlan | null {
  const [plan, setPlan] = React.useState<ToolbarOverflowPlan | null>(null);
  const itemsKey = items.map((item) => `${item.id}:${item.menu ? 1 : 0}`).join("|");
  const itemsRef = React.useRef(items);
  itemsRef.current = items;
  const getReservedWidthRef = React.useRef(getReservedWidth);
  getReservedWidthRef.current = getReservedWidth;

  React.useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!root || !measure) {
      return;
    }
    const update = () => {
      const widthOf = (id: string) =>
        measure
          .querySelector<HTMLElement>(`[data-toolbar-overflow-measure="${id}"]`)
          ?.getBoundingClientRect().width ?? 0;
      const style = getComputedStyle(root);
      const available =
        root.clientWidth -
        (Number.parseFloat(style.paddingLeft) || 0) -
        (Number.parseFloat(style.paddingRight) || 0);
      const next = planToolbarOverflow({
        available,
        reserved: getReservedWidthRef.current(root),
        gap: Number.parseFloat(style.columnGap) || 0,
        items: itemsRef.current.map(({ id, menu }) => ({ id, menu, width: widthOf(id) })),
        triggerWidth: widthOf(toolbarOverflowTriggerId),
      });
      setPlan((current) => (samePlan(current, next) ? current : next));
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(update);
    // The measuring row itself has no size; its items do (a status text changes width, a font
    // loads). The root's own children cover the reserved content.
    for (const element of [root, ...Array.from(root.children), ...Array.from(measure.children)]) {
      if (element !== measure) {
        observer.observe(element);
      }
    }
    return () => observer.disconnect();
  }, [itemsKey, rootRef, measureRef]);

  return plan;
}
