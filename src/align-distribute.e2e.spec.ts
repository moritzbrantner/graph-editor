import { expect, test, type Page } from "@playwright/test";

// Align and distribute (#217) on the real workbench example: nodes of three sizes, a pinned node
// and a collapsed group card, aligned and distributed from the toolbar menu on desktop and touch.

type Rect = { x: number; y: number; width: number; height: number };

const nodeIds = ["intake", "classify", "draft", "publish"];

/** Graph-coordinate bounds of every node and the collapsed group card, as drawn. */
async function itemRects(page: Page): Promise<Record<string, Rect>> {
  return page.evaluate((ids) => {
    const read = (element: Element | null): Rect | null => {
      if (!(element instanceof HTMLElement)) {
        return null;
      }
      return {
        x: Number.parseFloat(element.style.left),
        y: Number.parseFloat(element.style.top),
        width: element.offsetWidth,
        height: element.offsetHeight,
      };
    };
    const rects: Record<string, Rect> = {};
    for (const id of ids) {
      rects[id] = read(
        document.querySelector(`[data-slot='workflow-builder-node'][data-node-id='${id}']`),
      )!;
    }
    rects.notify = read(
      document.querySelector("[data-slot='workflow-builder-group'][data-group-id='notify']"),
    )!;
    return rects;
  }, nodeIds);
}

async function open(page: Page) {
  await page.goto("/?example=align-distribute");
  await expect(
    page.locator("[data-slot='workflow-builder-group'][data-group-id='notify']"),
  ).toHaveAttribute("data-collapsed", "true");
  await expect(page.locator("[data-slot='workflow-builder-node']")).toHaveCount(4);
}

async function selectAll(page: Page) {
  const surface = page.locator("[data-slot='workflow-builder-surface']").first();
  const box = (await surface.boundingBox())!;
  // An empty spot of the canvas, then the select-all hotkey.
  await page.mouse.click(box.x + box.width - 12, box.y + box.height - 12);
  await page.keyboard.press("ControlOrMeta+A");
  await expect(
    page.locator("[data-slot='workflow-builder-node'][data-selected='true']"),
  ).toHaveCount(4);
}

async function runAlign(page: Page, label: string, touch: boolean) {
  const trigger = page
    .locator("[data-slot='graph-workbench-toolbar']")
    .getByRole("button", { name: "Align and distribute" });
  await expect(trigger).toBeEnabled();
  if (touch) {
    await trigger.tap();
  } else {
    await trigger.click();
  }
  const item = page
    .locator("[data-slot='graph-workbench-align-menu']")
    .getByRole("menuitem", { name: label });
  if (touch) {
    await item.tap();
  } else {
    await item.click();
  }
  await expect(page.locator("[data-slot='graph-workbench-align-menu']")).toBeHidden();
}

test("aligns and distributes mixed sizes, a pinned node and a collapsed group from the toolbar", async ({
  page,
}, testInfo) => {
  const touch = testInfo.project.name === "mobile-chrome";
  if (!touch) {
    await page.setViewportSize({ width: 1400, height: 1000 });
  }
  await open(page);
  const before = await itemRects(page);
  // The example mixes a full, a compact and a minimized node with a collapsed card.
  expect(new Set(Object.values(before).map((rect) => rect.height)).size).toBeGreaterThan(2);

  await selectAll(page);
  await runAlign(page, "Align top", touch);
  // The pinned node anchors: every item's top edge moves to its top, and it never moves.
  await expect.poll(async () => (await itemRects(page)).intake.y).toBe(before.publish.y);
  const aligned = await itemRects(page);
  for (const [id, rect] of Object.entries(aligned)) {
    expect(rect.y, id).toBe(before.publish.y);
    expect(rect.x, id).toBe(before[id]!.x);
  }
  expect(aligned.publish).toEqual(before.publish);
  // The selection is kept, so the next command applies to the same items.
  await expect(
    page.locator("[data-slot='workflow-builder-node'][data-selected='true']"),
  ).toHaveCount(4);

  await runAlign(page, "Distribute horizontally", touch);
  await expect.poll(async () => (await itemRects(page)).classify.x).not.toBe(before.classify.x);
  const distributed = Object.values(await itemRects(page)).sort((a, b) => a.x - b.x);
  const gaps = distributed
    .slice(1)
    .map((rect, index) => rect.x - (distributed[index]!.x + distributed[index]!.width));
  for (const gap of gaps) {
    expect(Math.abs(gap - gaps[0]!)).toBeLessThanOrEqual(1);
  }
  expect(distributed[0]!.x).toBe(before.intake.x);
  expect((await itemRects(page)).publish).toEqual(before.publish);

  // Each command was one undoable step.
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(async () => (await itemRects(page)).classify.x).toBe(before.classify.x);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => itemRects(page)).toEqual(before);
});

test("the context pad offers the same menu for a multi-selection", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile-chrome", "The toolbar path covers touch");
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page);
  const before = await itemRects(page);
  await selectAll(page);
  await page
    .locator("[data-slot='graph-workbench-context-pad']")
    .getByRole("button", { name: "Align and distribute" })
    .click();
  await page.getByRole("menuitem", { name: "Align left" }).click();
  await expect.poll(async () => (await itemRects(page)).draft.x).toBe(before.publish.x);
  // Escape in the menu closes it and keeps the selection.
  await page
    .locator("[data-slot='graph-workbench-context-pad']")
    .getByRole("button", { name: "Align and distribute" })
    .click();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-slot='graph-workbench-align-menu']")).toBeHidden();
  await expect(
    page.locator("[data-slot='workflow-builder-node'][data-selected='true']"),
  ).toHaveCount(4);
});
