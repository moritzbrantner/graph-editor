// oxlint-disable no-await-in-loop -- zoom steps and gestures are dispatched in order.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Collapsed groups (#162) on the real workbench example: a dense pipeline with two groups,
// collapsed and expanded by the frame toggle, the command hotkeys and touch, at several zooms.

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";
const enrichmentMembers = new Set(["parse", "validate", "geo", "merge"]);
const internalEdges = [
  "edge-parse-output-merge-input",
  "edge-validate-output-merge-input",
  "edge-geo-output-merge-input",
];
const crossingEdges = [
  "edge-orders-output-parse-input",
  "edge-returns-output-validate-input",
  "edge-returns-output-geo-input",
  "edge-merge-output-aggregate-input",
  "edge-merge-output-warehouse-input",
];

const frame = (page: Page, groupId: string) =>
  page.locator(`[data-slot='workflow-builder-group'][data-group-id='${groupId}']`);
const toggle = (page: Page, groupId: string) =>
  page.locator(`[data-slot='workflow-builder-group-toggle'][data-group-id='${groupId}']`);
const nodeIds = (page: Page) =>
  page
    .locator("[data-slot='workflow-builder-node']")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-node-id")!).sort());
const edgePaths = (page: Page) =>
  page
    .locator("[data-slot='workflow-builder-edge-hit']")
    .evaluateAll((paths) =>
      Object.fromEntries(
        paths.map((path) => [path.getAttribute("data-edge-id")!, path.getAttribute("d")!]),
      ),
    );

/** Screen point where an edge's path starts (`0`) or ends (`1`). */
async function edgeEnd(page: Page, edgeId: string, at: 0 | 1) {
  return page
    .locator(`[data-slot='workflow-builder-edge-hit'][data-edge-id='${edgeId}']`)
    .evaluate((path, fraction) => {
      const geometry = path as SVGPathElement;
      const point = geometry.getPointAtLength(geometry.getTotalLength() * fraction);
      const matrix = geometry.getScreenCTM()!;
      return { x: point.x * matrix.a + matrix.e, y: point.y * matrix.d + matrix.f };
    }, at);
}

/** Screen center of a boundary port row's anchor dot on a collapsed card. */
async function portAnchor(page: Page, groupId: string, nodeId: string, direction: string) {
  const dot = page.locator(
    `[data-slot='workflow-builder-group-summary'][data-group-id='${groupId}'] [data-slot='workflow-builder-group-port'][data-node-id='${nodeId}'][data-port-direction='${direction}'] [data-slot='workflow-builder-group-port-anchor']`,
  );
  const box = (await dot.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function shoot(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}-${testInfo.project.name}.png`);
  await page.locator("[data-slot='workflow-builder']").first().screenshot({ path });
  await testInfo.attach(name, { path, contentType: "image/png" });
}

async function open(page: Page) {
  await page.goto("/?example=collapsible-groups");
  await expect(frame(page, "enrichment")).toBeVisible();
  await expect(page.locator("[data-slot='workflow-builder-node']")).toHaveCount(10);
}

test("collapses a dense group into a card, keeps crossing edges and restores it exactly", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Mouse and keyboard run on desktop");
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page);
  const expandedPaths = await edgePaths(page);
  const expandedNodes = await nodeIds(page);
  await shoot(page, testInfo, "dense");

  // Collapse from the frame's own control.
  await toggle(page, "enrichment").click();
  await expect(frame(page, "enrichment")).toHaveAttribute("data-collapsed", "true");
  await expect(toggle(page, "enrichment")).toHaveAttribute("aria-expanded", "false");
  // Members are not rendered; internal edges are gone; every crossing edge is still its own path.
  expect(await nodeIds(page)).toEqual(
    expandedNodes.filter((nodeId) => !enrichmentMembers.has(nodeId)),
  );
  const collapsedPaths = await edgePaths(page);
  for (const edgeId of internalEdges) expect(collapsedPaths[edgeId]).toBeUndefined();
  for (const edgeId of crossingEdges) expect(collapsedPaths[edgeId]).toBeDefined();
  await expect(frame(page, "enrichment")).toHaveAttribute(
    "aria-description",
    "Collapsed group: 4 nodes; 3 incoming and 2 outgoing connections; 3 internal connections hidden",
  );

  // Crossing edges end exactly on their boundary port anchors.
  const expectNear = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(1.5);
  };
  expectNear(
    await edgeEnd(page, "edge-orders-output-parse-input", 1),
    await portAnchor(page, "enrichment", "parse", "input"),
  );
  expectNear(
    await edgeEnd(page, "edge-merge-output-aggregate-input", 0),
    await portAnchor(page, "enrichment", "merge", "output"),
  );
  // No invisible targets: what is under the card's middle is the card.
  const cardBox = (await frame(page, "enrichment").boundingBox())!;
  expect(
    await page.evaluate(
      ({ x, y }) =>
        document
          .elementFromPoint(x, y)
          ?.closest("[data-slot='workflow-builder-group']")
          ?.getAttribute("data-group-id") ?? null,
      { x: cardBox.x + cardBox.width / 2, y: cardBox.y + cardBox.height / 2 },
    ),
  ).toBe("enrichment");
  await shoot(page, testInfo, "collapsed");

  // A crossing edge stays selectable on its own.
  const mid = await page
    .locator(
      "[data-slot='workflow-builder-edge-hit'][data-edge-id='edge-orders-output-parse-input']",
    )
    .evaluate((path) => {
      const geometry = path as SVGPathElement;
      const point = geometry.getPointAtLength(geometry.getTotalLength() * 0.3);
      const matrix = geometry.getScreenCTM()!;
      return { x: point.x * matrix.a + matrix.e, y: point.y * matrix.d + matrix.f };
    });
  await page.mouse.click(mid.x, mid.y);
  await expect(
    page.locator("[data-slot='workflow-builder-edge'][data-selected='true']"),
  ).toHaveCount(1);

  // Dragging the card moves it (and its members) as one; undo puts it back.
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 20);
  await page.mouse.down();
  await page.mouse.move(cardBox.x + cardBox.width / 2 + 62, cardBox.y + 20 + 31, { steps: 8 });
  await page.mouse.up();
  const movedBox = (await frame(page, "enrichment").boundingBox())!;
  expect(Math.abs(movedBox.x - cardBox.x - 62)).toBeLessThanOrEqual(1.5);
  expect(Math.abs(movedBox.y - cardBox.y - 31)).toBeLessThanOrEqual(1.5);
  await page.keyboard.press("Control+z");
  await expect
    .poll(async () => Math.round((await frame(page, "enrichment").boundingBox())!.x))
    .toBe(Math.round(cardBox.x));

  // Accessibility with a focused collapsed card and its toggle.
  await frame(page, "enrichment").focus();
  const results = await new AxeBuilder({ page })
    .include("[data-slot='workflow-builder']")
    .analyze();
  expect(
    results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    ),
  ).toEqual([]);

  // Keyboard: Tab from the card reaches its toggle; Enter expands it in place.
  await page.keyboard.press("Tab");
  await expect(toggle(page, "enrichment")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(frame(page, "enrichment")).not.toHaveAttribute("data-collapsed", "true");
  await expect(toggle(page, "enrichment")).toBeFocused();
  expect(await nodeIds(page)).toEqual(expandedNodes);
  expect(await edgePaths(page)).toEqual(expandedPaths);

  // Commands by hotkey: select the Reporting group, Mod+ArrowUp collapses, Mod+ArrowDown expands.
  await frame(page, "reporting").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Control+ArrowUp");
  await expect(frame(page, "reporting")).toHaveAttribute("data-collapsed", "true");
  await expect(frame(page, "reporting")).toBeFocused();
  await page.keyboard.press("Control+ArrowDown");
  await expect(frame(page, "reporting")).not.toHaveAttribute("data-collapsed", "true");
  expect(await edgePaths(page)).toEqual(expandedPaths);
});

test("collapse and expand at varied zoom keep edges attached", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Zoom toolbar runs on desktop");
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page);
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  for (const steps of [0, 1]) {
    for (let step = 0; step < steps; step += 1) await zoomOut.click();
    const expandedPaths = await edgePaths(page);
    await toggle(page, "enrichment").click();
    await expect(frame(page, "enrichment")).toHaveAttribute("data-collapsed", "true");
    const anchor = await portAnchor(page, "enrichment", "parse", "input");
    const end = await edgeEnd(page, "edge-orders-output-parse-input", 1);
    expect(Math.abs(anchor.x - end.x)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(anchor.y - end.y)).toBeLessThanOrEqual(1.5);
    await shoot(page, testInfo, `collapsed-zoom-${steps}`);
    await toggle(page, "enrichment").click();
    await expect(frame(page, "enrichment")).not.toHaveAttribute("data-collapsed", "true");
    expect(await edgePaths(page)).toEqual(expandedPaths);
  }
});

test("touch: a tap on the group toggle collapses and expands", async ({ page }, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Requires a touchscreen context");
  await open(page);
  await shoot(page, testInfo, "dense");
  const expandedPaths = await edgePaths(page);
  await toggle(page, "enrichment").tap();
  await expect(frame(page, "enrichment")).toHaveAttribute("data-collapsed", "true");
  for (const edgeId of crossingEdges) expect((await edgePaths(page))[edgeId]).toBeDefined();
  await shoot(page, testInfo, "collapsed");
  await toggle(page, "enrichment").tap();
  await expect(frame(page, "enrichment")).not.toHaveAttribute("data-collapsed", "true");
  expect(await edgePaths(page)).toEqual(expandedPaths);
});

test("find reveals a node hidden in a collapsed group", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Keyboard find runs on desktop");
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page);
  await toggle(page, "enrichment").click();
  await expect(frame(page, "enrichment")).toHaveAttribute("data-collapsed", "true");
  await frame(page, "enrichment").focus();
  await page.keyboard.press("Control+f");
  const input = page.getByRole("combobox", { name: "Find node" });
  await input.fill("Geo lookup");
  await expect(
    page.getByRole("listbox", { name: "Matching nodes" }).getByRole("option").first(),
  ).toContainText("in Enrichment");
  await page.keyboard.press("Enter");
  await expect(frame(page, "enrichment")).not.toHaveAttribute("data-collapsed", "true");
  const geo = page.locator("[data-slot='workflow-builder-node'][data-node-id='geo']");
  await expect(geo).toHaveAttribute("data-selected", "true");
  await expect
    .poll(() => geo.evaluate((element) => element.contains(document.activeElement)))
    .toBe(true);
  // One undo collapses the group again.
  await page.keyboard.press("Control+z");
  await expect(frame(page, "enrichment")).toHaveAttribute("data-collapsed", "true");
});

test("a selected collapsed group shows its ring (#242)", async ({ page }) => {
  await open(page);
  await frame(page, "reporting").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Control+ArrowUp");
  await expect(frame(page, "reporting")).toHaveAttribute("data-collapsed", "true");
  await expect(frame(page, "reporting")).toHaveAttribute("data-selected", "true");
  // A ring whose color the stylesheet does not define computes to `none`.
  const ring = await frame(page, "reporting").evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(ring).not.toBe("none");
});
