// oxlint-disable no-await-in-loop -- pointer and touch gestures are dispatched in order.
import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";

// Gesture ownership through pointer capture on the real workbench (#178, #185): a gesture keeps
// its pointer until release, wherever the pointer goes and whatever renders under it.

type Point = { x: number; y: number };

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const node = (page: Page, nodeId: string) =>
  page.locator(`[data-slot='workflow-builder-node'][data-node-id='${nodeId}']`);
const contextPad = (page: Page) => page.locator("[data-slot='graph-workbench-context-pad']");

const nodePosition = (locator: Locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { x: Number.parseFloat(style.left), y: Number.parseFloat(style.top) };
  });

const canvasZoom = (page: Page) =>
  page
    .locator("[data-slot='workflow-builder-viewport']")
    .evaluate((viewport) => new DOMMatrix(getComputedStyle(viewport).transform).a);

/** The node whose element is the hit target at `point`, if any. */
const nodeHitAt = (page: Page, point: Point) =>
  page.evaluate(
    ({ x, y }) =>
      document.elementFromPoint(x, y)?.closest("[data-node-id]")?.getAttribute("data-node-id") ??
      null,
    point,
  );

/** Whether the injected overlay is the hit target at `point`. */
const overlayIsHitAt = (page: Page, point: Point) =>
  page.evaluate(
    ({ x, y }) =>
      document.elementFromPoint(x, y)?.getAttribute("data-testid") === "overlay-under-drag",
    point,
  );

/** Node positions are whole graph units: a drag lands within one unit of the exact delta. */
async function expectPositionNear(locator: Locator, expected: Point) {
  await expect
    .poll(async () => {
      const actual = await nodePosition(locator);
      return Math.max(Math.abs(actual.x - expected.x), Math.abs(actual.y - expected.y));
    })
    .toBeLessThanOrEqual(1);
}

async function nextFrames(page: Page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

/**
 * Brings the canvas into the page viewport and scrolls it so `target` sits at its center, clear
 * of the minimap and the canvas edges.
 */
async function centerInCanvas(page: Page, target: Locator) {
  const surface = page.locator("[data-slot='workflow-builder-surface']");
  await surface.scrollIntoViewIfNeeded();
  const targetBox = (await target.boundingBox())!;
  await surface.evaluate((element, box) => {
    const rect = element.getBoundingClientRect();
    element.scrollLeft += box.x + box.width / 2 - (rect.left + rect.width / 2);
    element.scrollTop += box.y + box.height / 2 - (rect.top + rect.height / 2);
  }, targetBox);
  await nextFrames(page);
}

async function touch(
  session: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd",
  points: Point[] = [],
) {
  await session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
}

test("drags an unselected workbench node in one gesture while overlays appear under it (#185)", async ({
  page,
  context,
}, testInfo) => {
  await page.goto("/");
  await expect(node(page, "lead-created")).toBeVisible();
  // The first node whose header the press can reach once it is centered in the canvas.
  let found: Locator | null = null;
  let from: Point = { x: 0, y: 0 };
  for (const nodeId of await page
    .locator("[data-slot='workflow-builder-node']")
    .evaluateAll((elements) => elements.map((element) => element.getAttribute("data-node-id")!))) {
    const header = node(page, nodeId).locator("[data-slot='workflow-node-header']");
    await centerInCanvas(page, header);
    const headerBox = (await header.boundingBox())!;
    from = { x: headerBox.x + 60, y: headerBox.y + 10 };
    if ((await nodeHitAt(page, from)) === nodeId) {
      found = node(page, nodeId);
      break;
    }
  }
  expect(found, "a node header the press reaches").not.toBeNull();
  const target = found!;
  await expect(target).not.toHaveAttribute("data-selected", "true");
  const before = await nodePosition(target);
  const zoom = await canvasZoom(page);
  const session = isMobileProject(testInfo.project.name) ? await context.newCDPSession(page) : null;

  if (session) {
    await touch(session, "touchStart", [from]);
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
  }
  await nextFrames(page);

  // The press selected the node and opened its context pad. Whether that pad lands under the
  // pointer depends on the room around the node (the wire-tie journey hits it), so an overlay
  // outside the canvas now appears under the pointer and covers the whole drag path.
  await expect(contextPad(page)).toBeVisible();
  await page.evaluate(({ x, y }) => {
    const overlay = document.createElement("div");
    overlay.dataset.testid = "overlay-under-drag";
    Object.assign(overlay.style, {
      position: "fixed",
      left: `${x - 160}px`,
      top: `${y - 160}px`,
      width: "320px",
      height: "320px",
      zIndex: "2147483647",
    });
    document.body.append(overlay);
  }, from);
  expect(await overlayIsHitAt(page, from)).toBe(true);
  const to = { x: from.x + 90, y: from.y + 60 };
  expect(await overlayIsHitAt(page, to)).toBe(true);
  const steps = 10;
  const at = (step: number) => ({
    x: from.x + ((to.x - from.x) * step) / steps,
    y: from.y + ((to.y - from.y) * step) / steps,
  });

  if (session) {
    for (let step = 1; step <= steps; step += 1) {
      await touch(session, "touchMove", [at(step)]);
      await nextFrames(page);
    }
    await touch(session, "touchEnd");
  } else {
    await page.mouse.move(to.x, to.y, { steps });
    await page.mouse.up();
  }

  await expect(target).toHaveAttribute("data-selected", "true");
  await expectPositionNear(target, {
    x: before.x + (to.x - from.x) / zoom,
    y: before.y + (to.y - from.y) / zoom,
  });
});

test("a node drag released outside the canvas ends there and leaves the pointer free (#178)", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "A mouse leaves the canvas; a touch ends");
  await page.goto("/");
  const lead = node(page, "lead-created");
  await expect(lead).toBeVisible();
  const before = await nodePosition(lead);
  const zoom = await canvasZoom(page);
  const box = (await lead.locator("[data-slot='workflow-node-header']").boundingBox())!;
  const from = { x: box.x + box.width * 0.6, y: box.y + box.height - 8 };
  const surface = (await page.locator("[data-slot='workflow-builder-surface']").boundingBox())!;
  // Above the canvas, outside its surface.
  const outside = { x: from.x + 40, y: surface.y - 12 };

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y, { steps: 4 });
  await page.mouse.move(outside.x, outside.y, { steps: 6 });
  await page.mouse.up();

  const expected = { x: before.x + 40 / zoom, y: before.y + (outside.y - from.y) / zoom };
  await expectPositionNear(lead, expected);
  // Back over the canvas without a button: nothing follows the pointer any more.
  await page.mouse.move(from.x + 120, from.y + 60, { steps: 6 });
  await nextFrames(page);
  await expectPositionNear(lead, expected);
});
