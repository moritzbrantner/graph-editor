// oxlint-disable no-await-in-loop -- browser steps run strictly in sequence
import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * GraphWorkbench toolbar zoom and Fit view (#206) in the browser: the zoom buttons keep the middle
 * of the visible canvas in place, and Fit view brings every node, the group and the wire tie into
 * view for a small grid at the default zoom limits and a large one with a lower minimum zoom.
 */

type Viewport = { x: number; y: number; zoom: number };

async function open(page: Page, query: string) {
  await page.goto(`/?fixture=workbench-viewport&${query}`);
  await expect(surface(page)).toBeVisible();
}

async function viewport(page: Page): Promise<Viewport> {
  const text = await page.getByLabel("Workbench viewport state").textContent();
  return JSON.parse(text ?? "{}").viewport;
}

const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const commands = (page: Page) => page.getByRole("toolbar", { name: "Workbench commands" });
const nodes = (page: Page) => page.locator("[data-slot='workflow-builder-node']");

/** The middle of the visible surface, in surface pixels (what the viewport translates). */
function surfaceMiddle(page: Page) {
  return surface(page).evaluate((element) => ({
    x: element.scrollLeft + element.clientWidth / 2,
    y: element.scrollTop + element.clientHeight / 2,
  }));
}

/** Clicks a workbench zoom button and waits for the zoom to change. */
async function zoomByToolbar(page: Page, direction: "in" | "out") {
  const before = (await viewport(page)).zoom;
  await commands(page)
    .getByRole("button", { name: direction === "in" ? "Zoom in" : "Zoom out", exact: true })
    .click();
  await expect.poll(async () => (await viewport(page)).zoom).not.toBe(before);
}

async function expectInsideSurface(page: Page, locator: Locator) {
  const area = (await surface(page).boundingBox())!;
  const box = (await locator.boundingBox())!;
  expect(box.width).toBeGreaterThan(0);
  expect(box.x).toBeGreaterThanOrEqual(area.x);
  expect(box.y).toBeGreaterThanOrEqual(area.y);
  expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width);
  expect(box.y + box.height).toBeLessThanOrEqual(area.y + area.height);
}

test("toolbar zoom in and out keeps the middle of the canvas in place", async ({ page }) => {
  await open(page, "nodes=6&columns=2&x=40&y=40&zoom=1");
  const middle = await surfaceMiddle(page);
  const start = await viewport(page);
  const graphMiddle = {
    x: (middle.x - start.x) / start.zoom,
    y: (middle.y - start.y) / start.zoom,
  };
  const area = (await surface(page).boundingBox())!;
  const screenMiddle = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
  const corner = async () => {
    const box = (await nodes(page).first().boundingBox())!;
    return { x: box.x, y: box.y };
  };
  const startCorner = await corner();

  // Each step rounds the translation to a whole pixel.
  const expectMiddleFixed = async (steps: number) => {
    const current = await viewport(page);
    expect(Math.abs(current.x + graphMiddle.x * current.zoom - middle.x)).toBeLessThanOrEqual(
      steps,
    );
    expect(Math.abs(current.y + graphMiddle.y * current.zoom - middle.y)).toBeLessThanOrEqual(
      steps,
    );
    // On screen: the first node's corner scales away from (or towards) the middle of the canvas.
    const factor = current.zoom / start.zoom;
    const now = await corner();
    expect(
      Math.abs(now.x - (screenMiddle.x + (startCorner.x - screenMiddle.x) * factor)),
    ).toBeLessThanOrEqual(steps + 1);
    expect(
      Math.abs(now.y - (screenMiddle.y + (startCorner.y - screenMiddle.y) * factor)),
    ).toBeLessThanOrEqual(steps + 1);
  };

  for (let step = 0; step < 3; step += 1) {
    await zoomByToolbar(page, "in");
  }
  expect((await viewport(page)).zoom).toBeCloseTo(1.3);
  await expectMiddleFixed(3);

  for (let step = 0; step < 6; step += 1) {
    await zoomByToolbar(page, "out");
  }
  expect((await viewport(page)).zoom).toBeCloseTo(0.7);
  await expectMiddleFixed(9);
});

for (const scenario of [
  { name: "a small graph", query: "nodes=3&columns=1", count: 3 },
  { name: "a large graph", query: "nodes=30&columns=5&minZoom=0.1", count: 30 },
]) {
  test(`Fit view shows every node of ${scenario.name}, its group and its wire tie`, async ({
    page,
  }) => {
    // Start far away and zoomed in, so nothing is in view.
    await open(page, `${scenario.query}&x=-4000&y=-3000&zoom=1.5`);
    const before = await viewport(page);
    await commands(page).getByRole("button", { name: "Fit view", exact: true }).click();
    await expect.poll(() => viewport(page)).not.toEqual(before);

    await expect(nodes(page)).toHaveCount(scenario.count);
    for (let index = 0; index < scenario.count; index += 1) {
      await expectInsideSurface(page, nodes(page).nth(index));
    }
    await expectInsideSurface(page, page.locator("[data-slot='workflow-builder-group']"));
    await expectInsideSurface(page, page.locator("[data-slot='workflow-builder-wire-tie-frame']"));

    // Fitted, not a fixed zoom: Fit view again changes nothing.
    const fitted = await viewport(page);
    await commands(page).getByRole("button", { name: "Fit view", exact: true }).click();
    expect(await viewport(page)).toEqual(fitted);
  });
}
