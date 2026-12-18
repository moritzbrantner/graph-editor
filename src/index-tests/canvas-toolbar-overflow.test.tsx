import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { GraphCanvasToolbar } from "../react/graph-canvas/components/GraphCanvasToolbar";
import { planToolbarOverflow } from "../react/toolbar-overflow";

// The canvas toolbar keeps one row at every width (#224): actions that don't fit collapse into a
// "More actions" menu, and what fits never depends on the selection.

describe("planToolbarOverflow", () => {
  const items = [
    { id: "a", menu: true, width: 40 },
    { id: "b", menu: true, width: 40 },
    { id: "status", menu: false, width: 100 },
  ];
  const plan = (available: number) =>
    planToolbarOverflow({ available, reserved: 100, gap: 10, items, triggerWidth: 30 });

  test("keeps every item inline when the row fits", () => {
    expect(plan(400)).toEqual({ inline: 3, overflow: false, fits: true });
  });

  test("hides an item that has no menu entry without showing the trigger", () => {
    // 100 + 50 + 50 = 200: both actions fit once the status text is gone.
    expect(plan(250)).toEqual({ inline: 2, overflow: false, fits: true });
  });

  test("collapses the last actions into the menu and counts the trigger", () => {
    // 100 + 50 (a) + 40 (trigger) = 190.
    expect(plan(195)).toEqual({ inline: 1, overflow: true, fits: true });
    expect(plan(160)).toEqual({ inline: 0, overflow: true, fits: true });
  });

  test("reports a row that doesn't fit even fully collapsed", () => {
    expect(plan(120)).toEqual({ inline: 0, overflow: true, fits: false });
  });

  test("keeps everything inline before layout", () => {
    expect(plan(0)).toEqual({ inline: 3, overflow: false, fits: true });
  });
});

// A layout for jsdom: the toolbar is `toolbarWidth` wide, every measured action 40px, the title
// 80px, the zoom controls 150px and the detail text 100px; there is no gap.
let toolbarWidth = 0;
beforeEach(() => {
  toolbarWidth = 0;
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.dataset.slot === "workflow-builder-toolbar" ? toolbarWidth : 0;
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const element = this as HTMLElement;
    const width =
      element.dataset.toolbarOverflowMeasure === "detail-level"
        ? 100
        : element.dataset.toolbarOverflowMeasure !== undefined
          ? 40
          : element.dataset.slot === "workflow-builder-zoom-controls"
            ? 150
            : element.dataset.toolbarOverflowReserve !== undefined
              ? 80
              : 0;
    return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, width, height: 0 } as DOMRect;
  });
  // Radix positions menus with ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Toolbar(props: Partial<React.ComponentProps<typeof GraphCanvasToolbar>>) {
  return (
    <GraphCanvasToolbar
      zoom={1}
      detailLevel="labels"
      onFindNode={() => {}}
      onTraceDependencies={() => {}}
      onAddAnnotation={() => {}}
      onDeleteSelection={() => {}}
      {...props}
    />
  );
}

const inlineButton = (name: string) =>
  screen
    .getByRole("toolbar", { name: "Workflow builder controls" })
    .querySelector(`button[aria-label='${name}']`);
const actionNames = [
  "Find node",
  "Trace upstream",
  "Trace downstream",
  "Add note",
  "Delete selected",
];

describe("GraphCanvasToolbar overflow (#224)", () => {
  test("without layout every action is inline and there is no menu", () => {
    render(<Toolbar />);
    for (const name of actionNames) {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    }
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
  });

  test("a wide toolbar keeps every action and the detail level inline", () => {
    toolbarWidth = 80 + 150 + 100 + 5 * 40;
    render(<Toolbar />);
    for (const name of actionNames) {
      expect(inlineButton(name)).toBeTruthy();
    }
    const detail = document.querySelector("[data-slot='workflow-builder-detail-level']")!;
    expect(detail.className).not.toContain("sr-only");
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
  });

  test("a narrow toolbar collapses the trailing actions into the menu, keeping the level announced", () => {
    // Title, zoom, Find, Trace upstream and the trigger.
    toolbarWidth = 80 + 150 + 3 * 40;
    render(<Toolbar selectedLabel="Load" />);
    expect(inlineButton("Find node")).toBeTruthy();
    expect(inlineButton("Trace upstream")).toBeTruthy();
    for (const name of ["Trace downstream", "Add note", "Delete selected"]) {
      expect(inlineButton(name)).toBeNull();
    }
    const detail = document.querySelector("[data-slot='workflow-builder-detail-level']")!;
    expect(detail.className).toContain("sr-only");
    expect(detail.getAttribute("role")).toBe("status");
    expect(detail.textContent).toBe("Labels and ports");

    const trigger = screen.getByRole("button", { name: "More actions" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(
      Array.from(screen.getByRole("menu").querySelectorAll("[role^='menuitem']"), (item) =>
        item.textContent?.trim(),
      ),
    ).toEqual(["Trace downstream", "Add note", "Delete selected"]);
  });

  test("what fits never depends on the selection", () => {
    toolbarWidth = 80 + 150 + 3 * 40;
    const { rerender } = render(<Toolbar />);
    const inline = () => actionNames.filter((name) => inlineButton(name) !== null);
    const before = inline();
    rerender(<Toolbar selectedLabel="A very long selected node label that cannot fit" />);
    expect(inline()).toEqual(before);
    rerender(<Toolbar selectedLabel="A" />);
    expect(inline()).toEqual(before);
  });

  test("a menu action runs after the menu closes, with focus back on the trigger", async () => {
    toolbarWidth = 80 + 150 + 40;
    const onAddAnnotation = vi.fn();
    const onTraceDependencies = vi.fn();
    render(
      <Toolbar
        selectedLabel="Load"
        canTraceDependencies
        dependencyTraceDirection="upstream"
        onAddAnnotation={onAddAnnotation}
        onTraceDependencies={onTraceDependencies}
      />,
    );
    const trigger = screen.getByRole("button", { name: "More actions" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    // A pressed toggle is a checked item: its state is a check mark, not only a color.
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Trace upstream" }).getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      screen
        .getByRole("menuitemcheckbox", { name: "Trace downstream" })
        .getAttribute("aria-checked"),
    ).toBe("false");

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole("menuitem", { name: "Add note" }));
      expect(onAddAnnotation).not.toHaveBeenCalled();
      act(() => vi.runAllTimers());
    } finally {
      vi.useRealTimers();
    }
    expect(onAddAnnotation).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // A pressed trace clears from the menu, like its inline button.
    fireEvent.keyDown(trigger, { key: "Enter" });
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Trace upstream" }));
      act(() => vi.runAllTimers());
    } finally {
      vi.useRealTimers();
    }
    expect(onTraceDependencies).toHaveBeenCalledWith(null);
  });

  test("keys in the menu stay out of the hosts around the toolbar", () => {
    toolbarWidth = 80 + 150 + 40;
    const onKeyDown = vi.fn();
    render(
      // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- a host key listener
      <div onKeyDown={onKeyDown}>
        <Toolbar selectedLabel="Load" />
      </div>,
    );
    fireEvent.keyDown(screen.getByRole("button", { name: "More actions" }), { key: "Enter" });
    onKeyDown.mockClear();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Delete" });
    expect(onKeyDown).not.toHaveBeenCalled();
  });
});
