// oxlint-disable no-await-in-loop -- toolbar actions are checked in order.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// The canvas toolbar keeps one row at every width (#224): at 390px and 768px, with and without a
// selection, the canvas never moves, every action is either on the row or in its "More actions"
// menu, and the menu works with the keyboard and touch.

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const toolbar = (page: Page) => page.getByRole("toolbar", { name: "Workflow builder controls" });
const moreActions = (page: Page) => toolbar(page).getByRole("button", { name: "More actions" });
const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const nodeHeader = (page: Page, id: string) =>
  page.locator(
    `[data-slot='workflow-builder-node'][data-node-id='${id}'] [data-slot='workflow-node-header']`,
  );

type FixtureState = { selected: string[]; nodes: string[]; notes: number; zoom: number };

async function state(page: Page): Promise<FixtureState> {
  return JSON.parse((await page.getByLabel("Canvas toolbar state").textContent()) ?? "{}");
}

const actionNames = [
  "Zoom out",
  "Zoom in",
  "Fit view",
  "Find node",
  "Trace upstream",
  "Trace downstream",
  "Add note",
  "Delete selected",
];

/** The toolbar's geometry: where the canvas starts and how tall the row is. */
async function layout(page: Page) {
  const bar = (await toolbar(page).boundingBox())!;
  const area = (await surface(page).boundingBox())!;
  return { canvasTop: area.y, toolbarHeight: bar.height, toolbarRight: bar.x + bar.width };
}

async function activate(page: Page, testInfo: TestInfo, target: ReturnType<Page["locator"]>) {
  if (isMobileProject(testInfo.project.name)) {
    await target.tap();
  } else {
    await target.click();
  }
}

/** The names of the actions on the row (visible inside the viewport) and in the menu. */
async function reachableActions(page: Page, testInfo: TestInfo) {
  const viewportWidth = page.viewportSize()!.width;
  const reachable = new Set<string>();
  for (const name of actionNames) {
    const button = toolbar(page).getByRole("button", { name, exact: true });
    if ((await button.count()) === 1 && (await button.isVisible())) {
      const box = (await button.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth);
      reachable.add(name);
    }
  }
  if ((await moreActions(page).count()) > 0) {
    await activate(page, testInfo, moreActions(page));
    const menu = page.getByRole("menu", { name: "More actions" });
    await expect(menu).toBeVisible();
    for (const item of await menu.locator("[role^='menuitem']").all()) {
      const name = (await item.innerText()).split("\n")[0]!.trim();
      // Each action is either on the row or in the menu, never both.
      expect(reachable.has(name)).toBe(false);
      reachable.add(name);
    }
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
  }
  return reachable;
}

/**
 * Axe on the toolbar, or on its open menu: a modal menu hides the rest of the page from
 * assistive technology while it is open, as every canvas menu does.
 */
async function expectNoSeriousAxeViolations(
  page: Page,
  scope = "[data-slot='workflow-builder-toolbar']",
) {
  const results = await new AxeBuilder({ page }).include(scope).analyze();
  expect(
    results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    ),
  ).toEqual([]);
}

for (const width of [390, 768]) {
  test(`at ${width}px the toolbar keeps one row, the canvas stays put and every action is reachable`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/?fixture=canvas-toolbar");
    await expect(surface(page)).toBeVisible();

    const empty = await layout(page);
    // One row: no taller than two controls, never wider than the viewport.
    const zoomOut = (await toolbar(page).getByRole("button", { name: "Zoom out" }).boundingBox())!;
    expect(empty.toolbarHeight).toBeLessThan(zoomOut.height * 1.5);
    expect(empty.toolbarRight).toBeLessThanOrEqual(width);
    expect(await reachableActions(page, testInfo)).toEqual(new Set(actionNames));
    await expectNoSeriousAxeViolations(page);

    // Selecting the node with the long label changes nothing about the layout.
    await activate(page, testInfo, nodeHeader(page, "load"));
    await expect.poll(async () => (await state(page)).selected).toEqual(["load"]);
    const selected = await layout(page);
    expect(selected.canvasTop).toBeCloseTo(empty.canvasTop, 1);
    expect(selected.toolbarHeight).toBeCloseTo(empty.toolbarHeight, 1);
    expect(selected.toolbarRight).toBeLessThanOrEqual(width);
    expect(await reachableActions(page, testInfo)).toEqual(new Set(actionNames));
    await expectNoSeriousAxeViolations(page);

    if (width === 390) {
      // A narrow canvas has more actions than room.
      await expect(moreActions(page)).toBeVisible();
    }
  });
}

test("the More actions menu works with the keyboard, and its keys stay out of the canvas", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "The keyboard runs on desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?fixture=canvas-toolbar");
  await nodeHeader(page, "load").click();
  await expect.poll(async () => (await state(page)).selected).toEqual(["load"]);

  await moreActions(page).focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "More actions" });
  await expect(menu).toBeVisible();
  await expect(menu.locator("[role^='menuitem']").first()).toBeFocused();
  await expectNoSeriousAxeViolations(page, "[data-slot='workflow-builder-toolbar-menu']");
  // Delete pressed inside the menu is the menu's key, not the canvas's.
  await page.keyboard.press("Delete");
  expect((await state(page)).nodes).toEqual(["load", "clean"]);

  await menu.getByRole("menuitem", { name: "Delete selected" }).focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveCount(0);
  await expect.poll(async () => (await state(page)).nodes).toEqual(["clean"]);
  await expect(moreActions(page)).toBeFocused();

  // Add note from the menu: the new note's editor takes focus.
  await page.keyboard.press("Enter");
  await menu.getByRole("menuitem", { name: "Add note" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await state(page)).notes).toBe(1);
  await expect(page.locator("[data-slot='workflow-builder-annotation-editor']")).toBeFocused();
});

test("touch: the More actions menu adds a note without touching the canvas state", async ({
  page,
}, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Requires a touchscreen context");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?fixture=canvas-toolbar");
  await nodeHeader(page, "clean").tap();
  await expect.poll(async () => (await state(page)).selected).toEqual(["clean"]);
  const before = await state(page);

  await moreActions(page).tap();
  await page.getByRole("menuitem", { name: "Add note" }).tap();
  await expect.poll(async () => (await state(page)).notes).toBe(1);
  const after = await state(page);
  expect(after.nodes).toEqual(before.nodes);
  expect(after.zoom).toBe(before.zoom);
});
