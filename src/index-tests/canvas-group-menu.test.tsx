import {
  GraphCanvas,
  GraphWorkbench,
  createGraphEditorRuntime,
  ungroupGraphEditorGroup,
  type GraphCanvasEdge,
  type GraphCanvasGroup,
  type GraphCanvasGroupMenuItem,
  type GraphCanvasGroupTitleContext,
  type GraphCanvasNodeData,
  type GraphEditorDocument,
  type GraphEditorRuntimeState,
  type GraphEditorSelectionState,
  type GraphWorkbenchController,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Host group actions (#221): the group menu on the frame's or card's trigger, right-click,
// long-press and the keyboard, and a host title in place of the label.

const captures = new Map<number, Element>();

beforeEach(() => {
  captures.clear();
  Element.prototype.setPointerCapture = function setPointerCapture(pointerId: number) {
    captures.set(pointerId, this);
  };
  Element.prototype.hasPointerCapture = function hasPointerCapture(pointerId: number) {
    return captures.get(pointerId) === this;
  };
  Element.prototype.releasePointerCapture = function releasePointerCapture(pointerId: number) {
    if (captures.get(pointerId) === this) captures.delete(pointerId);
  };
  // Radix positions menus with ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  cleanup();
  // oxlint-disable-next-line typescript/no-explicit-any -- remove the stubs again
  const prototype = Element.prototype as any;
  delete prototype.setPointerCapture;
  delete prototype.hasPointerCapture;
  delete prototype.releasePointerCapture;
});

const port = (id: string) => ({ id, label: id === "in" ? "In" : "Out" });
function groupNodes(): GraphCanvasNodeData[] {
  return [
    { id: "src", label: "Source", x: 0, y: 100, outputs: [port("out")] },
    { id: "a", label: "Alpha", x: 300, y: 40, inputs: [port("in")], outputs: [port("out")] },
    { id: "b", label: "Beta", x: 300, y: 240, inputs: [port("in")], outputs: [port("out")] },
  ];
}
const groupEdges: GraphCanvasEdge[] = [
  { id: "src-a", sourceNodeId: "src", sourcePortId: "out", targetNodeId: "a", targetPortId: "in" },
  { id: "a-b", sourceNodeId: "a", sourcePortId: "out", targetNodeId: "b", targetPortId: "in" },
];

const frame = (groupId: string) =>
  document.querySelector<HTMLElement>(
    `[data-slot='workflow-builder-group'][data-group-id='${groupId}']`,
  )!;
const trigger = (groupId: string) =>
  document.querySelector<HTMLButtonElement>(
    `[data-slot='workflow-builder-group-menu-trigger'][data-group-id='${groupId}']`,
  );
const surface = () =>
  document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!;

// A browser marks every mouse pointer primary; jsdom defaults to false.
const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true };
const touch = { pointerId: 2, pointerType: "touch", isPrimary: true, button: 0 };

function Harness({
  collapsed = false,
  readOnly,
  getGroupMenuItems,
  renderGroupTitle,
  onNodes,
  onNodesEnd,
}: {
  collapsed?: boolean;
  readOnly?: boolean;
  getGroupMenuItems?: (group: GraphCanvasGroup) => GraphCanvasGroupMenuItem[];
  renderGroupTitle?: (context: GraphCanvasGroupTitleContext) => React.ReactNode | undefined;
  onNodes?: (nodes: GraphCanvasNodeData[]) => void;
  onNodesEnd?: (nodes: GraphCanvasNodeData[]) => void;
}) {
  const [nodes, setNodes] = React.useState(groupNodes);
  const [groups, setGroups] = React.useState<GraphCanvasGroup[]>([
    { id: "g", label: "Core", nodeIds: ["a", "b"], minimized: collapsed },
  ]);
  const [selection, setSelection] = React.useState<GraphEditorSelectionState>({
    nodeIds: [],
    edgeIds: [],
  });
  return (
    <>
      <GraphCanvas
        nodes={nodes}
        edges={groupEdges}
        groups={groups}
        readOnly={readOnly}
        semanticZoom={false}
        selectedNodeIds={selection.nodeIds}
        selectedEdgeIds={selection.edgeIds}
        selectedGroupIds={selection.groupIds ?? []}
        onSelectionStateChange={setSelection}
        onNodesChange={(next) => {
          onNodes?.(next);
          setNodes(next);
        }}
        onNodesChangeEnd={onNodesEnd}
        onGroupCollapsedChange={(groupId, next) =>
          setGroups((current) =>
            current.map((group) => (group.id === groupId ? { ...group, minimized: next } : group)),
          )
        }
        getGroupMenuItems={getGroupMenuItems}
        renderGroupTitle={renderGroupTitle}
      />
      <output aria-label="Selected groups">{(selection.groupIds ?? []).join(" ")}</output>
    </>
  );
}

const selectedGroups = () => screen.getByLabelText("Selected groups").textContent;

/** Radix returns focus on close in a timeout. */
const settleFocus = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

async function closeMenu(menu: HTMLElement) {
  act(() => {
    fireEvent.keyDown(menu, { key: "Escape" });
  });
  await settleFocus();
}

describe("GraphCanvas group menu", () => {
  test("without getGroupMenuItems, or with no actions, there is no trigger and no menu", () => {
    const { unmount } = render(<Harness />);
    expect(trigger("g")).toBeNull();
    expect(frame("g").getAttribute("aria-haspopup")).toBeNull();
    unmount();

    const getGroupMenuItems = vi.fn(() => []);
    render(<Harness getGroupMenuItems={getGroupMenuItems} />);
    expect(trigger("g")).toBeNull();
    act(() => {
      fireEvent.contextMenu(frame("g"), { clientX: 320, clientY: 60 });
      fireEvent.keyDown(frame("g"), { key: "ContextMenu" });
    });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(getGroupMenuItems).toHaveBeenCalled();
  });

  test.each([false, true])(
    "the trigger opens the menu on the frame and the card (collapsed: %s)",
    (collapsed) => {
      const onSelect = vi.fn();
      render(
        <Harness
          collapsed={collapsed}
          getGroupMenuItems={() => [
            { id: "rename", label: "Rename", onSelect },
            { id: "delete", label: "Delete contents", destructive: true, disabled: true },
          ]}
        />,
      );
      const button = trigger("g")!;
      expect(button.getAttribute("aria-haspopup")).toBe("menu");
      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(button.getAttribute("aria-label")).toBe("Open Core group menu");
      expect(frame("g").dataset.collapsed).toBe(collapsed ? "true" : undefined);

      act(() => {
        fireEvent.pointerDown(button, { ...mouse, button: 0 });
        fireEvent.click(button, { detail: 1 });
      });
      const menu = screen.getByRole("menu");
      expect(menu.dataset.groupId).toBe("g");
      expect(menu.getAttribute("aria-label")).toBe("Core");
      expect(button.getAttribute("aria-expanded")).toBe("true");
      // Opening selects the group; the trigger's press never started a canvas gesture.
      expect(selectedGroups()).toBe("g");
      expect(captures.size).toBe(0);
      expect(
        (screen.getByRole("menuitem", { name: "Delete contents" }) as HTMLElement).dataset.disabled,
      ).toBeDefined();

      act(() => {
        fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
      });
      expect(onSelect).toHaveBeenCalledTimes(1);
      const [group, context] = onSelect.mock.calls[0]!;
      expect(group).toMatchObject({ id: "g", label: "Core" });
      expect(context.input).toBe("pointer");
      expect(screen.queryByRole("menu")).toBeNull();
    },
  );

  test("a right-click on the frame opens the menu at the press point", () => {
    const onSelect = vi.fn();
    render(<Harness getGroupMenuItems={() => [{ id: "ungroup", label: "Ungroup", onSelect }]} />);
    expect(frame("g").getAttribute("aria-haspopup")).toBe("menu");
    act(() => {
      fireEvent.pointerDown(frame("g"), { ...mouse, button: 2, clientX: 320, clientY: 60 });
      fireEvent.contextMenu(frame("g"), { clientX: 320, clientY: 60 });
    });
    expect(screen.getByRole("menu")).toBeTruthy();
    expect(selectedGroups()).toBe("g");
    act(() => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Ungroup" }));
    });
    const context = onSelect.mock.calls[0]![1];
    expect(context).toMatchObject({ input: "pointer", clientPoint: { x: 320, y: 60 } });
    expect(context.graphPoint).toEqual({ x: 320, y: 60 });
  });

  test("ContextMenu or Shift+F10 on a focused frame opens it; Escape returns focus", async () => {
    const onSelect = vi.fn();
    render(
      <Harness
        collapsed
        getGroupMenuItems={() => [{ id: "ungroup", label: "Ungroup", onSelect }]}
      />,
    );
    act(() => {
      frame("g").focus();
      fireEvent.keyDown(frame("g"), { key: "F10", shiftKey: true });
    });
    expect(screen.getByRole("menu")).toBeTruthy();
    await closeMenu(screen.getByRole("menu"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(frame("g"));

    act(() => {
      fireEvent.keyDown(frame("g"), { key: "ContextMenu" });
    });
    act(() => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Ungroup" }));
    });
    expect(onSelect.mock.calls[0]![1].input).toBe("keyboard");
    await settleFocus();
    expect(document.activeElement).toBe(frame("g"));
  });

  test("the trigger activated by a key reports keyboard input and gets focus back", async () => {
    const onSelect = vi.fn();
    render(<Harness getGroupMenuItems={() => [{ id: "ungroup", label: "Ungroup", onSelect }]} />);
    act(() => {
      trigger("g")!.focus();
      // A key-activated button click has `detail` 0.
      fireEvent.click(trigger("g")!, { detail: 0 });
    });
    await closeMenu(screen.getByRole("menu"));
    expect(document.activeElement).toBe(trigger("g"));
    act(() => {
      fireEvent.click(trigger("g")!, { detail: 0 });
    });
    act(() => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Ungroup" }));
    });
    expect(onSelect.mock.calls[0]![1].input).toBe("keyboard");
  });

  test("a touch held on the frame opens the menu without moving; moving first drags", async () => {
    vi.useFakeTimers();
    try {
      const onNodes = vi.fn();
      const onNodesEnd = vi.fn();
      render(
        <Harness
          getGroupMenuItems={() => [{ id: "ungroup", label: "Ungroup" }]}
          onNodes={onNodes}
          onNodesEnd={onNodesEnd}
        />,
      );
      const at = { clientX: 320, clientY: 60 };

      // Moving past the click tolerance first is a drag, never a menu.
      act(() => {
        fireEvent.pointerDown(frame("g"), { ...touch, ...at });
        fireEvent.pointerMove(frame("g"), { ...touch, clientX: 360, clientY: 60 });
        vi.advanceTimersByTime(800);
      });
      expect(screen.queryByRole("menu")).toBeNull();
      act(() => {
        fireEvent.pointerUp(captures.get(2) ?? surface(), { ...touch, clientX: 360, clientY: 60 });
        vi.runOnlyPendingTimers();
      });
      expect(onNodes).toHaveBeenCalled();
      onNodes.mockClear();
      onNodesEnd.mockClear();

      // Held still: the menu opens at the press point and the group drag ends unmoved.
      act(() => {
        fireEvent.pointerDown(frame("g"), { ...touch, ...at });
        vi.advanceTimersByTime(600);
      });
      expect(screen.getByRole("menu")).toBeTruthy();
      expect(captures.size).toBe(0);
      act(() => {
        fireEvent.pointerUp(surface(), { ...touch, ...at });
        vi.runOnlyPendingTimers();
      });
      expect(onNodes).not.toHaveBeenCalled();
      // The browser's own long-press context menu does not open it a second time.
      act(() => {
        fireEvent.contextMenu(frame("g"), at);
      });
      expect(screen.getAllByRole("menu")).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  test("read-only canvases still offer the host's actions", () => {
    render(<Harness readOnly getGroupMenuItems={() => [{ id: "copy", label: "Copy name" }]} />);
    act(() => {
      fireEvent.click(trigger("g")!, { detail: 1 });
    });
    expect(screen.getByRole("menuitem", { name: "Copy name" })).toBeTruthy();
  });
});

describe("GraphCanvas group title", () => {
  test.each([false, true])(
    "renderGroupTitle replaces the label as an overlay (collapsed: %s)",
    (collapsed) => {
      const renderGroupTitle = vi.fn(({ group }: GraphCanvasGroupTitleContext) => (
        <input aria-label={`${group.label} group name`} defaultValue={group.label} />
      ));
      render(
        <Harness
          collapsed={collapsed}
          renderGroupTitle={renderGroupTitle}
          getGroupMenuItems={() => [{ id: "rename", label: "Rename" }]}
        />,
      );
      expect(renderGroupTitle).toHaveBeenLastCalledWith({
        group: expect.objectContaining({ id: "g" }),
        collapsed,
        selected: false,
        readOnly: false,
      });
      const input = screen.getByRole("textbox", { name: "Core group name" });
      // The field is not inside the frame (no nested control); the frame keeps its name.
      expect(frame("g").contains(input)).toBe(false);
      expect(frame("g").getAttribute("aria-label")).toBe("Core");
      expect(frame("g").textContent).not.toContain("Core");
      expect(
        input
          .closest("[data-slot='workflow-builder-group-title']")
          ?.hasAttribute("data-graph-canvas-overlay"),
      ).toBe(true);

      // Presses and keys in the title are its own: no selection, no drag, no canvas shortcut.
      act(() => {
        fireEvent.pointerDown(input, { ...mouse, button: 0, clientX: 330, clientY: 20 });
        fireEvent.keyDown(input, { key: "Delete" });
      });
      expect(selectedGroups()).toBe("");
      expect(captures.size).toBe(0);
      expect(trigger("g")).not.toBeNull();
    },
  );

  test("returning undefined keeps the default title", () => {
    render(<Harness renderGroupTitle={() => undefined} />);
    expect(document.querySelector("[data-slot='workflow-builder-group-title']")).toBeNull();
    expect(frame("g").textContent).toContain("Core");
  });
});

describe("GraphWorkbench group actions", () => {
  function groupedDocument(): GraphEditorDocument {
    return {
      nodes: groupNodes(),
      edges: groupEdges,
      groups: [{ id: "g", label: "Core", nodeIds: ["a", "b"] }],
    } as GraphEditorDocument;
  }

  test("passes the document's group and the controller; an action is one undo step", () => {
    const runtimeRef = { current: null as unknown as GraphEditorRuntimeState };
    const seen: { group?: unknown; controller?: GraphWorkbenchController } = {};
    const renderGroupTitle = vi.fn(() => undefined);
    function Host() {
      const [runtime, setRuntime] = React.useState(() =>
        createGraphEditorRuntime({ initialDocument: groupedDocument() }),
      );
      runtimeRef.current = runtime;
      return (
        <GraphWorkbench
          runtime={runtime}
          onRuntimeChange={setRuntime}
          groupMenuLabel="Group"
          renderGroupTitle={renderGroupTitle}
          getGroupMenuItems={(group, controller) => {
            seen.group = group;
            seen.controller = controller;
            return [
              {
                id: "ungroup",
                label: "Ungroup",
                onSelect: () =>
                  controller.actions.updateDocument(
                    ungroupGraphEditorGroup(controller.document, group.id),
                  ),
              },
            ];
          }}
        />
      );
    }
    render(<Host />);
    expect(seen.group).toBe(runtimeRef.current.document.groups![0]);
    expect(renderGroupTitle).toHaveBeenCalledWith(
      expect.objectContaining({ group: runtimeRef.current.document.groups![0] }),
      expect.objectContaining({ actions: expect.any(Object) }),
    );
    const before = runtimeRef.current.document;

    act(() => {
      fireEvent.click(trigger("g")!, { detail: 1 });
    });
    expect(screen.getByRole("menu").getAttribute("aria-label")).toBe("Group");
    expect(runtimeRef.current.selection.groupIds).toEqual(["g"]);
    // Delete inside the menu deletes nothing on the canvas.
    act(() => {
      fireEvent.keyDown(screen.getByRole("menuitem", { name: "Ungroup" }), { key: "Delete" });
    });
    expect(runtimeRef.current.document.nodes).toHaveLength(3);
    act(() => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Ungroup" }));
    });
    expect(runtimeRef.current.document.groups ?? []).toEqual([]);
    expect(runtimeRef.current.document.nodes).toEqual(before.nodes);

    act(() => seen.controller!.actions.undo());
    expect(runtimeRef.current.document).toEqual(before);
  });
});
