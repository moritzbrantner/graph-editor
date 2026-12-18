import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Find and focus existing nodes, and dependency path highlighting (#161), in the browser: a dense
 * branching pipeline in GraphWorkbench with repeated labels and a node far off-screen. Finding
 * and tracing select, move the viewport and highlight, but never edit the document.
 */

type FixtureState = {
  selection: string[];
  viewport: { x: number; y: number; zoom: number };
  documentEdits: number;
};

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

async function open(page: Page, query = "") {
  await page.goto(`/?fixture=find-and-trace${query}`);
  await expect(page.locator("[data-slot='workflow-builder-surface']")).toBeVisible();
}

async function state(page: Page): Promise<FixtureState> {
  return JSON.parse((await page.getByLabel("Find and trace state").textContent()) ?? "{}");
}

const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const node = (page: Page, id: string) =>
  page.locator(`[data-slot='workflow-builder-node'][data-node-id='${id}']`);
const finder = (page: Page) => page.getByRole("combobox", { name: "Find node" });
const traceStatus = (page: Page) =>
  page.locator("[data-slot='workflow-builder-dependency-trace-status']");

/** Opens the finder: Ctrl+F on desktop, the toolbar's Find button on a phone. */
async function openFinder(page: Page, projectName: string) {
  if (isMobileProject(projectName)) {
    await page
      .getByRole("toolbar", { name: "Workbench commands" })
      .getByRole("button", { name: "Find node" })
      .click();
  } else {
    await surface(page).focus();
    await page.keyboard.press("Control+F");
  }
  await expect(finder(page)).toBeFocused();
}

async function findAndChoose(page: Page, projectName: string, query: string) {
  await openFinder(page, projectName);
  await finder(page).fill(query);
  await page.keyboard.press("Enter");
  await expect(finder(page)).toHaveCount(0);
}

async function expectInsideSurface(page: Page, locator: Locator) {
  const area = (await surface(page).boundingBox())!;
  const box = (await locator.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(area.x);
  expect(box.y).toBeGreaterThanOrEqual(area.y);
  expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width);
  expect(box.y + box.height).toBeLessThanOrEqual(area.y + area.height);
}

async function shoot(page: Page, testInfo: import("@playwright/test").TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}-${testInfo.project.name}.png`);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: "image/png" });
}

// Selection and viewport change in one event (#208); a host that applies changes in a later
// microtask must still end up with both.
for (const host of [
  { name: "", query: "" },
  { name: " (host applies changes later)", query: "&applyLater=microtask" },
]) {
  test(`finds an off-screen node and brings its full bounds into view, focused${host.name}`, async ({
    page,
  }, testInfo) => {
    await open(page, host.query);
    const before = await state(page);
    const archive = node(page, "archive-report");
    // Far outside the initial view: not even rendered, or rendered outside the surface.
    if ((await archive.count()) > 0) {
      const area = (await surface(page).boundingBox())!;
      const box = (await archive.boundingBox())!;
      expect(box.x > area.x + area.width || box.y > area.y + area.height).toBe(true);
    }

    await openFinder(page, testInfo.project.name);
    await finder(page).fill("archive");
    await expect(page.getByRole("option")).toHaveCount(1);
    await expect(page.getByRole("option")).toContainText("Archive · compliance");
    await shoot(page, testInfo, "finder-open");
    await page.keyboard.press("Enter");

    await expect.poll(async () => (await state(page)).selection).toEqual(["archive-report"]);
    await expect(archive).toBeVisible();
    await expectInsideSurface(page, archive);
    await expect(archive.locator("[data-slot='workflow-node-select']")).toBeFocused();
    await expect(archive).toHaveAttribute("data-detail-level", "full");
    const after = await state(page);
    expect(after.viewport.zoom).toBeGreaterThanOrEqual(0.5);
    expect(after.viewport.zoom).toBeLessThanOrEqual(1.75);
    expect(after.viewport).not.toEqual(before.viewport);
    expect(after.documentEdits).toBe(0);
    await expect(page.getByRole("button", { name: "Undo" }).first()).toBeDisabled();
    await shoot(page, testInfo, `found-off-screen${host.query ? "-apply-later" : ""}`);
  });
}

test("repeated labels are told apart; Escape closes without changing anything", async ({
  page,
}, testInfo) => {
  await open(page);
  await openFinder(page, testInfo.project.name);
  await finder(page).fill("merge");
  const options = page.getByRole("option");
  // One "Merge" per stage, plus the Merge stage's other nodes.
  await expect(options.first()).toContainText("Merge");
  const details = await options.evaluateAll((elements) =>
    elements
      .filter((element) => element.querySelector("span")?.textContent === "Merge")
      .map((element) => element.querySelector("span:last-child")?.textContent),
  );
  expect(details).toHaveLength(6);
  expect(new Set(details).size).toBe(6);
  expect(details).toContain("Ingest · growth · in Intake · ingest-events");

  const before = await state(page);
  await page.keyboard.press("Escape");
  await expect(finder(page)).toHaveCount(0);
  expect(await state(page)).toEqual(before);

  // Arrow keys pick a later result.
  await openFinder(page, testInfo.project.name);
  await finder(page).fill("merge");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  const chosen = await page.getByRole("option", { selected: true }).getAttribute("data-node-id");
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await state(page)).selection).toEqual([chosen]);
  await expectInsideSurface(page, node(page, chosen!));
});

test("traces upstream and downstream across branches and clears with Escape", async ({
  page,
}, testInfo) => {
  await open(page);
  await findAndChoose(page, testInfo.project.name, "score prices");
  await expect.poll(async () => (await state(page)).selection).toEqual(["score-prices"]);

  await page
    .locator("[data-slot='graph-workbench-context-pad']")
    .getByRole("button", { name: "Trace upstream" })
    .click();
  // Two branches per node: 14 upstream nodes over 20 connections, every branch kept.
  await expect(traceStatus(page)).toHaveText("Upstream of Score prices: 14 nodes, 20 connections");
  await expect(node(page, "score-prices")).toHaveAttribute("data-dependency-trace", "root");
  await expect(node(page, "merge-prices")).toHaveAttribute("data-dependency-trace", "upstream");
  await expect(node(page, "merge-events")).toHaveAttribute("data-dependency-trace", "upstream");
  await expect(node(page, "score-stock")).toHaveAttribute("data-dependency-trace", "dimmed");
  await expect(
    page.locator("[data-slot='workflow-builder-edge'][data-dependency-trace='upstream']"),
  ).not.toHaveCount(0);
  // Highlighting is not selection: only the root is selected.
  await expect(
    page.locator("[data-slot='workflow-builder-node'][data-selected='true']"),
  ).toHaveCount(1);
  await shoot(page, testInfo, "trace-upstream");

  await page
    .locator("[data-slot='workflow-builder-dependency-trace']")
    .getByRole("button", { name: "Downstream" })
    .click();
  await expect(traceStatus(page)).toHaveText("Downstream of Score prices: 2 nodes, 2 connections");
  await expect(node(page, "publish-prices")).toHaveAttribute("data-dependency-trace", "downstream");
  await expect(node(page, "publish-stock")).toHaveAttribute("data-dependency-trace", "downstream");
  await expect(node(page, "merge-prices")).toHaveAttribute("data-dependency-trace", "dimmed");
  await shoot(page, testInfo, "trace-downstream");

  await surface(page).focus();
  await page.keyboard.press("Escape");
  await expect(traceStatus(page)).toHaveCount(0);
  await expect(node(page, "merge-prices")).not.toHaveAttribute("data-dependency-trace", /.*/);
  const after = await state(page);
  expect(after.selection).toEqual(["score-prices"]);
  expect(after.documentEdits).toBe(0);
});

test("finding and tracing work read-only", async ({ page }, testInfo) => {
  await open(page, "&readOnly=true");
  await findAndChoose(page, testInfo.project.name, "publish orders");
  await expect.poll(async () => (await state(page)).selection).toEqual(["publish-orders"]);
  await page
    .getByRole("toolbar", { name: "Workbench commands" })
    .getByRole("button", { name: "Trace downstream" })
    .click();
  await expect(traceStatus(page)).toHaveText("Downstream of Publish orders: 1 node, 1 connection");
  await expect(node(page, "publish-orders")).toHaveAttribute("data-dependency-trace", "root");
  expect((await state(page)).documentEdits).toBe(0);
});
