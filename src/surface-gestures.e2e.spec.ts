// oxlint-disable no-await-in-loop -- pointer and touch gestures are dispatched in order.
import { expect, test, type Page } from "@playwright/test";

// Surface gesture bindings (#191): the same fixture canvas with the built-in mapping and with
// Workflow Editor's mapping derived from input bindings. Wheel pan, wheel zoom anchoring, drag pan
// and modifier marquee go through GraphCanvas's one gesture owner in both.

type Point = { x: number; y: number };
type Viewport = { x: number; y: number; zoom: number };

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";
const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");

async function readViewport(page: Page): Promise<Viewport> {
  return JSON.parse((await page.getByLabel("Viewport").textContent()) ?? "null") as Viewport;
}

/** An empty canvas point in the lower right, clear of the fixture nodes. */
async function emptyPoint(page: Page): Promise<Point> {
  const box = (await surface(page).boundingBox())!;
  const point = { x: box.x + box.width - 40, y: box.y + box.height - 40 };
  const empty = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.getAttribute("data-slot") ?? null,
    point,
  );
  expect(["workflow-builder-surface", "workflow-builder-viewport"]).toContain(empty);
  return point;
}

/**
 * The point GraphCanvas zooms around, in the coordinates of the viewport translation: inside the
 * surface border and in its scrolled content (a native wheel may have scrolled the surface).
 */
async function surfacePoint(page: Page, client: Point): Promise<Point> {
  const box = (await surface(page).boundingBox())!;
  const offset = await surface(page).evaluate((element) => ({
    x: element.scrollLeft - element.clientLeft,
    y: element.scrollTop - element.clientTop,
  }));
  return { x: client.x - box.x + offset.x, y: client.y - box.y + offset.y };
}

/** The graph point drawn under a client point, read from the rendered viewport. */
async function graphPointAt(page: Page, client: Point): Promise<Point> {
  return page.evaluate(({ x, y }) => {
    const viewport = document.querySelector<HTMLElement>(
      "[data-slot='workflow-builder-viewport']",
    )!;
    const rect = viewport.getBoundingClientRect();
    const zoom = Number(viewport.style.getPropertyValue("--graph-canvas-zoom"));
    return { x: (x - rect.left) / zoom, y: (y - rect.top) / zoom };
  }, client);
}

async function withKey(page: Page, key: string, action: () => Promise<void>) {
  await page.keyboard.down(key);
  await action();
  await page.keyboard.up(key);
}

async function wheelAt(page: Page, at: Point, deltaX: number, deltaY: number) {
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(deltaX, deltaY);
}

async function dragFrom(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** The graph point under `anchor` before the zoom stays under it after (rounded to a pixel). */
function expectAnchored(before: Viewport, after: Viewport, anchor: Point) {
  const graph = { x: (anchor.x - before.x) / before.zoom, y: (anchor.y - before.y) / before.zoom };
  expect(Math.abs(after.x + graph.x * after.zoom - anchor.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.y + graph.y * after.zoom - anchor.y)).toBeLessThanOrEqual(1);
}

const mappings = [
  {
    name: "built-in mapping",
    query: "mapping=default",
    plainWheel: (start: Viewport) => start,
    shiftWheel: (start: Viewport) => start,
    zoomIn: (zoom: number) => expect(zoom).toBeCloseTo(1.1, 5),
  },
  {
    name: "Workflow Editor mapping",
    query: "",
    plainWheel: (start: Viewport) => ({ ...start, x: start.x - 100 }),
    shiftWheel: (start: Viewport) => ({ ...start, y: start.y - 100 }),
    // Continuous: exp(0.002 * 100).
    zoomIn: (zoom: number) => expect(zoom).toBeCloseTo(Math.exp(0.2), 2),
  },
];

for (const mapping of mappings) {
  test.describe(mapping.name, () => {
    test.beforeEach(async ({ page }, testInfo) => {
      test.skip(
        isMobileProject(testInfo.project.name),
        "Wheel and modifier drags are desktop input",
      );
      await page.goto(`/?fixture=surface-gestures&${mapping.query}`);
      await expect(surface(page)).toBeVisible();
    });

    test("wheel pans and ctrl+wheel zooms around the pointer", async ({ page }) => {
      const at = await emptyPoint(page);
      const start = await readViewport(page);

      await wheelAt(page, at, 0, 100);
      await expect.poll(() => readViewport(page)).toEqual(mapping.plainWheel(start));
      const afterPlain = await readViewport(page);

      await withKey(page, "Shift", () => wheelAt(page, at, 0, 100));
      await expect.poll(() => readViewport(page)).toEqual(mapping.shiftWheel(afterPlain));
      const beforeZoom = await readViewport(page);
      const graphBefore = await graphPointAt(page, at);

      await withKey(page, "Control", () => wheelAt(page, at, 0, -100));
      await expect.poll(async () => (await readViewport(page)).zoom).toBeGreaterThan(1);
      const afterZoom = await readViewport(page);
      mapping.zoomIn(afterZoom.zoom);
      expectAnchored(beforeZoom, afterZoom, await surfacePoint(page, at));
      // On screen: the same graph point stays under the pointer, scrolled surface or not.
      const graphAfter = await graphPointAt(page, at);
      expect(Math.abs(graphAfter.x - graphBefore.x) * afterZoom.zoom).toBeLessThanOrEqual(1);
      expect(Math.abs(graphAfter.y - graphBefore.y) * afterZoom.zoom).toBeLessThanOrEqual(1);
    });

    test("a plain drag pans and a modifier drag draws a marquee", async ({ page }) => {
      const from = await emptyPoint(page);

      await dragFrom(page, from, { x: from.x - 80, y: from.y - 40 });
      await expect.poll(() => readViewport(page)).toEqual({ x: -80, y: -40, zoom: 1 });
      await expect(page.getByLabel("Selected nodes")).toHaveText("");

      const box = (await surface(page).boundingBox())!;
      for (const key of ["Shift", "Control"]) {
        await withKey(page, key, () => dragFrom(page, from, { x: box.x + 8, y: box.y + 8 }));
        await expect(page.getByLabel("Selected nodes")).toHaveText("a,b,c");
        expect(await readViewport(page)).toEqual({ x: -80, y: -40, zoom: 1 });
        // An empty-canvas click clears the selection for the next modifier.
        await page.mouse.click(from.x, from.y);
        await expect(page.getByLabel("Selected nodes")).toHaveText("");
      }
    });
  });
}

test("one-finger touch keeps panning under a remapped mouse drag", async ({
  page,
  context,
}, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Touch input runs on the mobile project");
  await page.goto("/?fixture=surface-gestures");
  await surface(page).scrollIntoViewIfNeeded();
  const from = await emptyPoint(page);
  const session = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: Point[] = []) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: points });

  await touch("touchStart", [from]);
  for (let step = 1; step <= 8; step += 1) {
    await touch("touchMove", [{ x: from.x - step * 6, y: from.y - step * 4 }]);
  }
  await touch("touchEnd");

  await expect.poll(() => readViewport(page)).toEqual({ x: -48, y: -32, zoom: 1 });
});
