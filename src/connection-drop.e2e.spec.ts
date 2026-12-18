// oxlint-disable no-await-in-loop -- pointer and touch gestures are dispatched in order.
import { expect, test, type CDPSession, type Page } from "@playwright/test";

// `onConnectionDrop` (#193): a connection drag released over the empty canvas reports its source
// port and the release point in graph coordinates at a non-default pan and zoom. The fixture
// creates and connects a node there, so the created node must appear under the release point.

type Point = { x: number; y: number };

/** The fixture's `defaultViewport`. */
const fixtureViewport = { x: 30, y: 40, zoom: 0.75 };

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const node = (page: Page, nodeId: string) =>
  page.locator(`[data-slot='workflow-builder-node'][data-node-id='${nodeId}']`);
const preview = (page: Page) => page.locator("[data-slot='workflow-builder-connection-preview']");

async function lastDrop(page: Page) {
  const text = await page.getByLabel("Last connection drop").textContent();
  return JSON.parse(text ?? "null") as {
    operation: string;
    endpoint: { nodeId: string; portId: string; direction: string };
    target: string;
    nodeId?: string;
    clientPoint: Point;
    graphPoint: Point;
    pointerType: string;
  };
}

/** The graph point under `client`, from the surface box, its scroll and the known pan and zoom. */
const expectedGraphPoint = (page: Page, client: Point) =>
  surface(page).evaluate(
    (element, { client, viewport }) => {
      const rect = element.getBoundingClientRect();
      const originX = rect.left + element.clientLeft - element.scrollLeft + viewport.x;
      const originY = rect.top + element.clientTop - element.scrollTop + viewport.y;
      return {
        x: (client.x - originX) / viewport.zoom,
        y: (client.y - originY) / viewport.zoom,
      };
    },
    { client, viewport: fixtureViewport },
  );

const isEmptyCanvasAt = (page: Page, point: Point) =>
  page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y);
    return Boolean(
      element?.closest("[data-slot='workflow-builder-surface']") &&
      !element.closest("[data-slot='workflow-builder-node']"),
    );
  }, point);

async function nextFrames(page: Page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

async function touch(
  session: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd",
  points: Point[] = [],
) {
  await session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
}

/** Drags from `from` to `to` with the mouse, or with one finger when `session` is given. */
async function dragWire(page: Page, from: Point, to: Point, session: CDPSession | null) {
  const steps = 10;
  if (session) {
    await touch(session, "touchStart", [from]);
    await nextFrames(page);
    for (let step = 1; step <= steps; step += 1) {
      await touch(session, "touchMove", [
        {
          x: from.x + ((to.x - from.x) * step) / steps,
          y: from.y + ((to.y - from.y) * step) / steps,
        },
      ]);
      await nextFrames(page);
    }
    await touch(session, "touchEnd");
    return;
  }
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  await page.mouse.up();
}

async function outputCenter(page: Page) {
  const box = (await page.getByRole("button", { name: "Start Source Out" }).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/?fixture=connection-drop");
  await expect(node(page, "source")).toBeVisible();
  await surface(page).scrollIntoViewIfNeeded();
});

test("a wire released over the empty canvas creates a connected node at the release point", async ({
  page,
  context,
}, testInfo) => {
  const mobile = isMobileProject(testInfo.project.name);
  const session = mobile ? await context.newCDPSession(page) : null;
  const surfaceBox = (await surface(page).boundingBox())!;
  const from = await outputCenter(page);
  const to = {
    x: Math.round(surfaceBox.x + Math.min(surfaceBox.width - 40, 330)),
    y: Math.round(surfaceBox.y + 130),
  };
  expect(await isEmptyCanvasAt(page, to)).toBe(true);
  const expected = await expectedGraphPoint(page, to);

  await dragWire(page, from, to, session);

  await expect(page.getByLabel("Drop count")).toHaveText("1");
  const drop = await lastDrop(page);
  expect(drop).toMatchObject({
    operation: "create",
    endpoint: { nodeId: "source", portId: "out", direction: "output" },
    target: "canvas",
    clientPoint: to,
    pointerType: mobile ? "touch" : "mouse",
  });
  expect(drop.graphPoint.x).toBeCloseTo(expected.x, 1);
  expect(drop.graphPoint.y).toBeCloseTo(expected.y, 1);

  // The host took the drop: one connected node whose corner sits under the release point.
  await expect(page.getByLabel("Edge count")).toHaveText("1");
  await expect(preview(page)).toHaveCount(0);
  const created = (await node(page, "created-2").boundingBox())!;
  expect(Math.abs(created.x - to.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(created.y - to.y)).toBeLessThanOrEqual(2);
});

test("a wire released on a node body reports the node, and Escape reports nothing", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Touch drops are covered by the create path");
  const header = (await node(page, "sink")
    .locator("[data-slot='workflow-node-header']")
    .boundingBox())!;
  const to = { x: header.x + header.width / 2, y: header.y + header.height / 2 };

  await dragWire(page, await outputCenter(page), to, null);

  await expect(page.getByLabel("Drop count")).toHaveText("1");
  expect(await lastDrop(page)).toMatchObject({ target: "node", nodeId: "sink" });
  await expect(page.getByLabel("Edge count")).toHaveText("0");
  await expect(preview(page)).toHaveCount(0);

  // Escape cancels the drag: its release afterwards is no drop.
  const from = await outputCenter(page);
  const surfaceBox = (await surface(page).boundingBox())!;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(surfaceBox.x + 330, surfaceBox.y + 130, { steps: 8 });
  await expect(preview(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(preview(page)).toHaveCount(0);
  await page.mouse.up();

  await expect(page.getByLabel("Drop count")).toHaveText("1");
  await expect(page.getByLabel("Edge count")).toHaveText("0");
});
