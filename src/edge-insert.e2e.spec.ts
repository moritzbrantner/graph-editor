// oxlint-disable no-await-in-loop -- pointer and touch gestures are dispatched in order.
import { expect, test, type CDPSession, type Page } from "@playwright/test";

// Node-over-Edge insertion and the Edge menu (#200). The fixture validates with its own port-type
// rule, splits the Edge in one edit and asks at the drop point when several port pairs fit. Hit
// geometry is checked on a curved Edge and on an Edge routed through a wire tie, at the fixture's
// non-default zoom and after zooming in.

type Point = { x: number; y: number };

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const node = (page: Page, nodeId: string) =>
  page.locator(`[data-slot='workflow-builder-node'][data-node-id='${nodeId}']`);
const hitPath = (page: Page, edgeId: string) =>
  page.locator(`[data-slot='workflow-builder-edge-hit'][data-edge-id='${edgeId}']`);
const preview = (page: Page) => page.locator("[data-slot='workflow-builder-edge-drop-preview']");
const hint = (page: Page) => page.locator("[data-slot='workflow-builder-edge-drop-hint']");
const edgesReadout = (page: Page) => page.getByLabel("Edges", { exact: true });

/** The client point at `fraction` of an Edge's drawn length. */
function pointOnEdge(page: Page, edgeId: string, fraction: number) {
  return hitPath(page, edgeId).evaluate((element, at) => {
    const path = element as SVGPathElement;
    const point = path.getPointAtLength(path.getTotalLength() * at);
    const matrix = path.getScreenCTM()!;
    return {
      x: matrix.a * point.x + matrix.c * point.y + matrix.e,
      y: matrix.b * point.x + matrix.d * point.y + matrix.f,
    };
  }, fraction);
}

async function headerCenter(page: Page, nodeId: string) {
  const box = (await node(page, nodeId)
    .locator("[data-slot='workflow-node-header']")
    .boundingBox())!;
  return { x: box.x + Math.min(box.width / 2, 40), y: box.y + box.height / 2 };
}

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

/**
 * Presses at `from` and moves through `path` with the mouse, or with one finger when `session` is
 * given. The pointer stays down; call `release`.
 */
async function dragThrough(page: Page, from: Point, path: Point[], session: CDPSession | null) {
  if (session) {
    await touch(session, "touchStart", [from]);
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
  }
  await nextFrames(page);
  let current = from;
  for (const to of path) {
    await moveAlong(page, current, to, session);
    current = to;
  }
}

/** Moves a pressed mouse or finger from `from` to `to` in steps. */
async function moveAlong(page: Page, from: Point, to: Point, session: CDPSession | null) {
  const steps = 8;
  for (let step = 1; step <= steps; step += 1) {
    const point = {
      x: from.x + ((to.x - from.x) * step) / steps,
      y: from.y + ((to.y - from.y) * step) / steps,
    };
    if (session) {
      await touch(session, "touchMove", [point]);
    } else {
      await page.mouse.move(point.x, point.y);
    }
    await nextFrames(page);
  }
}

async function release(page: Page, session: CDPSession | null) {
  if (session) {
    await touch(session, "touchEnd");
  } else {
    await page.mouse.up();
  }
  await nextFrames(page);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/?fixture=edge-insert");
  await expect(node(page, "double")).toBeVisible();
  await surface(page).scrollIntoViewIfNeeded();
});

for (const zoomSteps of [0, 2]) {
  test(`dragging a node onto a curved connection previews and splits it (zoom steps ${zoomSteps})`, async ({
    page,
    context,
  }, testInfo) => {
    const mobile = isMobileProject(testInfo.project.name);
    test.skip(mobile && zoomSteps > 0, "Wheel zoom is a desktop gesture");
    const session = mobile ? await context.newCDPSession(page) : null;
    if (zoomSteps > 0) {
      const box = (await surface(page).boundingBox())!;
      await page.mouse.move(box.x + 40, box.y + 40);
      await page.keyboard.down("Control");
      for (let step = 0; step < zoomSteps; step += 1) {
        await page.mouse.wheel(0, -100);
        await nextFrames(page);
      }
      await page.keyboard.up("Control");
    }
    const target = await pointOnEdge(page, "number-display", 0.3);

    await dragThrough(page, await headerCenter(page, "double"), [target], session);

    await expect(preview(page)).toHaveAttribute("data-valid", "true");
    await expect(preview(page)).toHaveAttribute("data-edge-id", "number-display");
    await expect(page.locator("[data-slot='workflow-builder-edge-drop-leg']")).toHaveCount(2);
    await expect(hint(page)).toContainText("Insert Double");
    await expect(page.locator("[data-slot='workflow-builder-edge-drop-status']")).toHaveText(
      "Insert Double",
    );

    await release(page, session);
    await expect(preview(page)).toHaveCount(0);
    await expect(edgesReadout(page)).toHaveText("double-display number-double text-log");
  });
}

test("a refused node shows why, and Escape keeps a drag an ordinary move", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Touch drags are covered by the split path");
  const target = await pointOnEdge(page, "number-display", 0.3);

  await dragThrough(page, await headerCenter(page, "stringify"), [target], null);
  await expect(preview(page)).toHaveAttribute("data-valid", "false");
  await expect(page.locator("[data-slot='workflow-builder-edge-drop-leg']")).toHaveCount(0);
  await expect(hint(page)).toContainText("Stringify needs a number input and a number output");
  await release(page, null);
  await expect(preview(page)).toHaveCount(0);
  await expect(edgesReadout(page)).toHaveText("number-display text-log");
  await expect(page.getByLabel("Edge drop count")).toHaveText("0");

  // Escape during a valid hover drops the preview; going back over the Edge does not re-arm it.
  const again = await pointOnEdge(page, "number-display", 0.35);
  await dragThrough(page, await headerCenter(page, "double"), [again], null);
  await expect(preview(page)).toHaveAttribute("data-valid", "true");
  await page.keyboard.press("Escape");
  await expect(preview(page)).toHaveCount(0);
  await page.mouse.move(again.x + 30, again.y + 40, { steps: 4 });
  await page.mouse.move(again.x, again.y, { steps: 4 });
  await expect(preview(page)).toHaveCount(0);
  await release(page, null);
  await expect(edgesReadout(page)).toHaveText("number-display text-log");
});

test("a tied connection is hit along its tie detour, not its direct line", async ({
  page,
  context,
}, testInfo) => {
  const session = isMobileProject(testInfo.project.name) ? await context.newCDPSession(page) : null;
  const from = await headerCenter(page, "trim");
  // The direct line between the two ports is empty canvas once the Edge is tied.
  const text = (await node(page, "text").boundingBox())!;
  const log = (await node(page, "log").boundingBox())!;
  const directLine = { x: (text.x + text.width + log.x) / 2, y: text.y + text.height / 2 };
  const onDetour = await pointOnEdge(page, "text-log", 0.25);

  await dragThrough(page, from, [directLine], session);
  await expect(preview(page)).toHaveCount(0);
  await moveAlong(page, directLine, onDetour, session);
  await expect(preview(page)).toHaveAttribute("data-edge-id", "text-log");
  await expect(preview(page)).toHaveAttribute("data-valid", "true");
  await release(page, session);
  await expect(edgesReadout(page)).toHaveText("number-display text-trim trim-log");
  // The tie's only member was split, so the tie is gone with it.
  await expect(page.locator("[data-slot='workflow-builder-wire-tie']")).toHaveCount(0);
});

test("several port pairs ask at the drop point instead of guessing", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Touch drags are covered by the split path");
  const target = await pointOnEdge(page, "number-display", 0.4);

  await dragThrough(page, await headerCenter(page, "add"), [target], null);
  await expect(preview(page)).toHaveAttribute("data-valid", "true");
  await expect(hint(page)).toContainText("choose its ports on drop");
  // No port pair yet: both ghost wires meet the node's sides.
  await expect(page.locator("[data-slot='workflow-builder-edge-drop-leg']")).toHaveCount(2);
  await release(page, null);

  const dialog = page.getByRole("dialog", { name: "Choose ports" });
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(Math.abs(box.x - target.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(box.y - target.y)).toBeLessThanOrEqual(2);
  await expect(edgesReadout(page)).toHaveText("number-display text-log");
  await dialog.getByRole("button", { name: "Through right → sum" }).click();
  await expect(edgesReadout(page)).toHaveText("add-display number-add text-log");
});

test("the Edge menu opens from a right-click and from the keyboard", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "The touch path is the long-press test");
  const target = await pointOnEdge(page, "number-display", 0.3);

  await page.mouse.click(target.x, target.y, { button: "right" });
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Insert Stringify" })).toBeDisabled();
  await menu.getByRole("menuitem", { name: "Insert Double" }).click();
  await expect(menu).toHaveCount(0);
  await expect(edgesReadout(page)).toHaveText("double-8-display number-double-8 text-log");

  // Keyboard: Shift+F10 on the focused tied Edge, then Escape returns focus to it.
  await hitPath(page, "text-log").focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Insert Trim" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(hitPath(page, "text-log")).toBeFocused();
  await expect(edgesReadout(page)).toHaveText("double-8-display number-double-8 text-log");

  await page.keyboard.press("ContextMenu");
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Insert Trim" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(edgesReadout(page)).toHaveText(
    "double-8-display number-double-8 text-trim-9 trim-9-log",
  );
});

test("a touch long-press on a connection opens its menu", async ({ page, context }, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Long-press is the touch path");
  const session = await context.newCDPSession(page);
  const target = await pointOnEdge(page, "number-display", 0.3);

  await touch(session, "touchStart", [target]);
  await page.waitForTimeout(700);
  await touch(session, "touchEnd");

  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await menu.getByRole("menuitem", { name: "Insert Double" }).tap();
  await expect(edgesReadout(page)).toHaveText("double-8-display number-double-8 text-log");
});

test("a palette template dropped on a connection is inserted there", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "HTML drag and drop is a desktop gesture");
  const target = await pointOnEdge(page, "number-display", 0.3);
  const box = (await surface(page).boundingBox())!;

  await page
    .locator("[data-template-id='double']")
    .dragTo(surface(page), { targetPosition: { x: target.x - box.x, y: target.y - box.y } });

  await expect(edgesReadout(page)).toHaveText("double-8-display number-double-8 text-log");
  await expect(page.getByLabel("Node count")).toHaveText("9");
  await expect(preview(page)).toHaveCount(0);

  // Away from every Edge the host's canvas drop is untouched (this fixture ignores it).
  await page
    .locator("[data-template-id='double']")
    .dragTo(surface(page), { targetPosition: { x: 60, y: box.height - 30 } });
  await expect(page.getByLabel("Node count")).toHaveText("9");
});
