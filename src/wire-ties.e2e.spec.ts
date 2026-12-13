// oxlint-disable no-await-in-loop -- pointer and touch gestures are dispatched in order.
import { readFile } from "node:fs/promises";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type CDPSession, type Page, type TestInfo } from "@playwright/test";

// Wire ties (#83) on the real workbench example: four crossing edges, tied, moved, inspected,
// undone, removed, exported and reopened, by mouse, keyboard and touch.

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const edges = {
  telemetry: "edge-telemetry-output-archive-input",
  billing: "edge-billing-output-analytics-input",
  search: "edge-search-output-alerting-input",
  identity: "edge-identity-output-audit-log-input",
} as const;

type TieState = { id: string; x: number; y: number; count: number };

const ties = (page: Page) => page.locator("[data-slot='workflow-builder-wire-tie']");
const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");

async function tieStates(page: Page): Promise<TieState[]> {
  return ties(page).evaluateAll((elements) =>
    elements.map((element) => ({
      id: element.getAttribute("data-wire-tie-id")!,
      x: Number(element.getAttribute("data-x")),
      y: Number(element.getAttribute("data-y")),
      count: Number(element.getAttribute("data-edge-count")),
    })),
  );
}

async function tiedEdgeIds(page: Page) {
  return page
    .locator("[data-slot='workflow-builder-edge-hit'][data-wire-tie-id]")
    .evaluateAll((paths) => paths.map((path) => path.getAttribute("data-edge-id")).sort());
}

/** Screen point of a graph point, through the canvas viewport transform. */
async function graphToScreen(page: Page, x: number, y: number) {
  return page.locator("[data-slot='workflow-builder-viewport']").evaluate(
    (viewport, point) => {
      const rect = viewport.getBoundingClientRect();
      const zoom = new DOMMatrix(getComputedStyle(viewport).transform).a;
      return { x: rect.left + point.x * zoom, y: rect.top + point.y * zoom };
    },
    { x, y },
  );
}

async function viewportTransform(page: Page) {
  return page
    .locator("[data-slot='workflow-builder-viewport']")
    .evaluate((viewport) => getComputedStyle(viewport).transform);
}

/** A screen point `fraction` along an edge's rendered path. */
async function pointOnEdge(page: Page, edgeId: string, fraction: number) {
  return page
    .locator(`[data-slot='workflow-builder-edge-hit'][data-edge-id='${edgeId}']`)
    .evaluate((path, at) => {
      const geometry = path as SVGPathElement;
      const point = geometry.getPointAtLength(geometry.getTotalLength() * at);
      const matrix = geometry.getScreenCTM()!;
      return { x: point.x * matrix.a + matrix.e, y: point.y * matrix.d + matrix.f };
    }, fraction);
}

async function mouseDrag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
}

async function touchDrag(
  touch: CDPSession,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let step = 1; step <= 10; step += 1) {
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: from.x + ((to.x - from.x) * step) / 10, y: from.y + ((to.y - from.y) * step) / 10 },
      ],
    });
  }
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  await testInfo.attach(name, { body: await page.screenshot(), contentType: "image/png" });
}

/** Draws a tie stroke at graph x = 400 from above Telemetry's edge to below Search's. */
async function tieThreeWithTheTool(page: Page) {
  await page.getByRole("button", { name: "Tie tool" }).click();
  await mouseDrag(page, await graphToScreen(page, 400, 100), await graphToScreen(page, 400, 600));
}

test("ties three crossing edges, moves and inspects the tie, and keeps it through edits", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Mouse geometry runs on desktop");
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.goto("/?example=wire-tie-bundle");
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(4);
  await attach(page, testInfo, "before: four crossing edges");

  // 1. Tie three of the four crossing edges with one stroke.
  await tieThreeWithTheTool(page);
  await expect(ties(page)).toHaveCount(1);
  const [created] = await tieStates(page);
  expect(created!.count).toBe(3);
  expect(await tiedEdgeIds(page)).toEqual([edges.billing, edges.search, edges.telemetry].sort());
  await expect(page.getByRole("button", { name: "Tie tool" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await attach(page, testInfo, "tied: three edges in one tie");

  // Hit geometry: the tie sits at its graph position and nothing covers its center.
  const tieCenter = await graphToScreen(page, created!.x, created!.y);
  const tieBox = (await ties(page).boundingBox())!;
  expect(Math.abs(tieBox.x + tieBox.width / 2 - tieCenter.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(tieBox.y + tieBox.height / 2 - tieCenter.y)).toBeLessThanOrEqual(1);
  expect(
    await page.evaluate(
      ({ x, y }) =>
        document.elementFromPoint(x, y)?.closest("[data-slot='workflow-builder-wire-tie']") !==
        null,
      tieCenter,
    ),
  ).toBe(true);

  // 2. Move the tie: one gesture owner, so neither the viewport nor any node moves.
  const transformBefore = await viewportTransform(page);
  const nodeBoxes = () =>
    page.locator("[data-slot='workflow-builder-node']").evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return [Math.round(rect.x), Math.round(rect.y)];
      }),
    );
  const nodesBefore = await nodeBoxes();
  await mouseDrag(page, tieCenter, { x: tieCenter.x + 62, y: tieCenter.y + 124 });
  const [moved] = await tieStates(page);
  // The tie follows the pointer in graph units (62/124px at 62% zoom), within rounding.
  expect(moved!.id).toBe(created!.id);
  expect(Math.abs(moved!.x - (created!.x + 100))).toBeLessThanOrEqual(1);
  expect(Math.abs(moved!.y - (created!.y + 200))).toBeLessThanOrEqual(1);
  expect(await viewportTransform(page)).toBe(transformBefore);
  await expect(page.locator("[data-slot='workflow-builder-marquee']")).toHaveCount(0);
  expect(await nodeBoxes()).toEqual(nodesBefore);
  await page.mouse.move(5, 5);
  await attach(page, testInfo, "after: tie moved");

  // 3. Select one member: its whole route and both ports are revealed.
  const billingPoint = await pointOnEdge(page, edges.billing, 0.15);
  await page.mouse.click(billingPoint.x, billingPoint.y);
  await expect(
    page.locator(
      `[data-slot='workflow-builder-edge'][data-selected='true'][data-wire-tie-id='${moved!.id}']`,
    ),
  ).toHaveCount(1);
  await expect(page.locator("[data-slot='workflow-builder-wire-tie-endpoint']")).toHaveText([
    "From Billing · Event",
    "To Analytics · Event",
  ]);
  await attach(page, testInfo, "inspect: selected member reveals both ports");

  // 4. Moving a node and zooming keep the tie in graph coordinates.
  const billingEndBefore = await page
    .locator(`[data-slot='workflow-builder-edge-hit'][data-edge-id='${edges.billing}']`)
    .getAttribute("d");
  const analyticsHeader = page
    .locator("[data-slot='workflow-builder-node'][data-node-id='analytics']")
    .locator("[data-slot='workflow-node-header']");
  const headerBox = (await analyticsHeader.boundingBox())!;
  // Select first: the workbench context pad appears on selection, and a pad that pops up under
  // a drag in progress swallows its pointer events (a pre-existing workbench behavior).
  await page.mouse.click(headerBox.x + 60, headerBox.y + 10);
  await mouseDrag(
    page,
    { x: headerBox.x + 60, y: headerBox.y + 10 },
    { x: headerBox.x - 60, y: headerBox.y + 40 },
  );
  expect(await tieStates(page)).toEqual([moved]);
  await expect
    .poll(() =>
      page
        .locator(`[data-slot='workflow-builder-edge-hit'][data-edge-id='${edges.billing}']`)
        .getAttribute("d"),
    )
    .not.toBe(billingEndBefore);
  await page.getByRole("button", { name: /^Zoom in/ }).click();
  expect(await tieStates(page)).toEqual([moved]);
  const zoomedCenter = await graphToScreen(page, moved!.x, moved!.y);
  const zoomedBox = (await ties(page).boundingBox())!;
  expect(Math.abs(zoomedBox.x + zoomedBox.width / 2 - zoomedCenter.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(zoomedBox.y + zoomedBox.height / 2 - zoomedCenter.y)).toBeLessThanOrEqual(1);

  // 5. Undo/redo: the node move, the tie move and the creation are one step each.
  const undo = page.getByRole("button", { name: /^Undo/ });
  const redo = page.getByRole("button", { name: /^Redo/ });
  await undo.click();
  await undo.click();
  expect(await tieStates(page)).toEqual([created]);
  await undo.click();
  await expect(ties(page)).toHaveCount(0);
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(4);
  await redo.click();
  await redo.click();
  expect(await tieStates(page)).toEqual([moved]);

  // 6. Remove the tie with its control: every edge stays.
  await ties(page).hover();
  await page.getByRole("button", { name: `Remove wire tie ${moved!.id}` }).click();
  await expect(ties(page)).toHaveCount(0);
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(4);
  await expect(page.getByText("4 edges")).toBeVisible();
  await undo.click();
  expect(await tieStates(page)).toEqual([moved]);

  // 7. Export, reset and reopen: the layout survives and connectivity is identical.
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /^Export JSON/ }).click();
  const download = await downloadPromise;
  const exportedPath = testInfo.outputPath("wire-ties.json");
  await download.saveAs(exportedPath);
  const exported = JSON.parse(await readFile(exportedPath, "utf8")) as {
    edges: Array<{ id: string; sourceNodeId: string; targetNodeId: string }>;
    wireTies: Array<{ id: string; edgeIds: string[]; x: number; y: number }>;
  };
  expect(exported.wireTies).toEqual([
    {
      id: moved!.id,
      edgeIds: [edges.telemetry, edges.billing, edges.search],
      x: moved!.x,
      y: moved!.y,
    },
  ]);
  await page.getByRole("button", { name: "Reset", exact: true }).first().click();
  await expect(ties(page)).toHaveCount(0);
  await page.locator("input[type='file']").setInputFiles(exportedPath);
  await expect(ties(page)).toHaveCount(1);
  expect(await tieStates(page)).toEqual([moved]);
  expect(
    await page
      .locator("[data-slot='workflow-builder-edge-hit']")
      .evaluateAll((paths) => paths.map((path) => path.getAttribute("data-edge-id"))),
  ).toEqual(exported.edges.map((edge) => edge.id));

  // 8. Deleting a member updates membership and never fabricates an edge.
  const searchPoint = await pointOnEdge(page, edges.search, 0.15);
  await page.mouse.click(searchPoint.x, searchPoint.y);
  await page.keyboard.press("Delete");
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(3);
  expect((await tieStates(page))[0]!.count).toBe(2);
  expect(await tiedEdgeIds(page)).toEqual([edges.billing, edges.telemetry].sort());
  await undo.click();
  expect((await tieStates(page))[0]!.count).toBe(3);
});

test("ties, moves and removes by keyboard; Escape cancels previews", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Keyboard path runs on desktop");
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.goto("/?example=wire-tie-bundle");

  // Select three edges from the keyboard: Enter selects, Shift+Enter extends.
  await page.locator(`[data-edge-id='${edges.telemetry}']`).focus();
  await page.keyboard.press("Enter");
  for (const edgeId of [edges.billing, edges.search]) {
    await page.locator(`[data-edge-id='${edgeId}']`).focus();
    await page.keyboard.press("Shift+Enter");
  }
  await expect(page.locator("[data-slot='workflow-builder-edge'][data-selected]")).toHaveCount(1);
  const tieCommand = page.getByRole("button", { name: /^Tie connections/ });
  await expect(tieCommand).toBeEnabled();
  await tieCommand.focus();
  await page.keyboard.press("Enter");
  await expect(ties(page)).toHaveCount(1);
  const [created] = await tieStates(page);
  expect(created!.count).toBe(3);

  // Arrow keys move a focused tie (Alt for fine steps); each press is one undoable move.
  await ties(page).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Alt+ArrowDown");
  expect(await tieStates(page)).toEqual([{ ...created!, x: created!.x + 10, y: created!.y + 1 }]);
  await page.keyboard.press("Control+z");
  expect(await tieStates(page)).toEqual([{ ...created!, x: created!.x + 10 }]);

  // Escape cancels a pointer move in progress: the committed position stays.
  const box = (await ties(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 140, { steps: 6 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(await tieStates(page)).toEqual([{ ...created!, x: created!.x + 10 }]);

  // Escape also discards a tie stroke.
  await page.getByRole("button", { name: "Tie tool" }).click();
  const start = await graphToScreen(page, 600, 60);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  const end = await graphToScreen(page, 600, 700);
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await expect(page.locator("[data-slot='workflow-builder-wire-tie-stroke']")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-slot='workflow-builder-wire-tie-stroke']")).toHaveCount(0);
  await expect(ties(page)).toHaveCount(1);

  // Accessibility: no serious violations with a focused tie and its remove control shown.
  await ties(page).focus();
  const results = await new AxeBuilder({ page })
    .include("[data-slot='workflow-builder']")
    .analyze();
  expect(
    results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    ),
  ).toEqual([]);

  // Delete on the focused tie unties; the edges stay.
  await page.keyboard.press("Delete");
  await expect(ties(page)).toHaveCount(0);
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(4);

  // Reduced motion: ties render and work without any animation dependency.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Control+z");
  await expect(ties(page)).toHaveCount(1);
  await ties(page).focus();
  await attach(page, testInfo, "reduced motion: focused tie with remove control");
});

test("touch: the tie tool draws, a drag moves, a tap reveals removal", async ({
  page,
  context,
}, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Requires a touchscreen context");
  // Fixed graph positions: widen the viewport so the crossing is visible, keeping touch input.
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.goto("/?example=wire-tie-bundle");
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(4);
  const touch = await context.newCDPSession(page);
  const transformBefore = await viewportTransform(page);

  await page.getByRole("button", { name: "Tie tool" }).tap();
  await expect(surface(page)).toHaveAttribute("data-wire-tie-mode", "true");
  await touchDrag(touch, await graphToScreen(page, 400, 100), await graphToScreen(page, 400, 600));
  await expect(ties(page)).toHaveCount(1);
  const [created] = await tieStates(page);
  expect(created!.count).toBe(3);
  // The stroke owned the touch: the canvas neither panned nor scrolled.
  expect(await viewportTransform(page)).toBe(transformBefore);
  await attach(page, testInfo, "touch: tied");

  const box = (await ties(page).boundingBox())!;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await touchDrag(touch, center, { x: center.x + 31, y: center.y + 62 });
  const [moved] = await tieStates(page);
  expect(Math.abs(moved!.x - (created!.x + 50))).toBeLessThanOrEqual(1);
  expect(Math.abs(moved!.y - (created!.y + 100))).toBeLessThanOrEqual(1);
  expect(await viewportTransform(page)).toBe(transformBefore);

  const movedBox = (await ties(page).boundingBox())!;
  await page.touchscreen.tap(movedBox.x + movedBox.width / 2, movedBox.y + movedBox.height / 2);
  const remove = page.getByRole("button", { name: `Remove wire tie ${moved!.id}` });
  await expect(remove).toHaveCSS("opacity", "1");
  await attach(page, testInfo, "touch: tapped tie shows its remove control");
  await remove.tap();
  await expect(ties(page)).toHaveCount(0);
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(4);
});

test("a larger culled graph renders only nearby ties and keeps members across the viewport", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Large-graph geometry runs on desktop");
  await page.goto("/?fixture=large-graph&nodes=2000&edges=5000&ties=200");
  await expect(surface(page)).toHaveAttribute("data-virtualized", "true");
  const rendered = await ties(page).count();
  expect(rendered).toBeGreaterThan(0);
  expect(rendered).toBeLessThan(40);
  await attach(page, testInfo, "large graph: ties near the viewport");

  // Every rendered tie's members render too, even when an endpoint is culled.
  const missing = await page.evaluate(() =>
    [...document.querySelectorAll("[data-slot='workflow-builder-wire-tie']")].flatMap((tie) => {
      const id = tie.getAttribute("data-wire-tie-id");
      const members = document.querySelectorAll(
        `[data-slot='workflow-builder-edge'][data-wire-tie-id='${id}']`,
      ).length;
      return members === Number(tie.getAttribute("data-edge-count")) ? [] : [id];
    }),
  );
  expect(missing).toEqual([]);

  // Moving a tie in the dense graph commits once and keeps its members routed through it.
  const first = ties(page).first();
  const [before] = await tieStates(page);
  const box = (await first.boundingBox())!;
  await mouseDrag(
    page,
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    { x: box.x + box.width / 2 + 40, y: box.y + box.height / 2 + 40 },
  );
  const after = (await tieStates(page)).find((tie) => tie.id === before!.id)!;
  expect(after).toEqual({ ...before!, x: before!.x + 40, y: before!.y + 40 });
  expect(
    await page
      .locator(`[data-slot='workflow-builder-edge'][data-wire-tie-id='${before!.id}']`)
      .evaluateAll((paths) => paths.map((path) => path.getAttribute("d"))),
  ).toEqual(expect.arrayContaining([expect.stringContaining(`${after.x} ${after.y}`)]));
});
