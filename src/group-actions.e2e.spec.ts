// oxlint-disable no-await-in-loop -- zoom steps and touch gestures are dispatched in order.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type CDPSession, type Page, type TestInfo } from "@playwright/test";

// Host group actions (#221) on the real workbench example: the playground passes a group menu
// (Rename, Collapse/Expand, Ungroup, Delete contents) and an inline rename title through
// GraphWorkbench, and GraphCanvas draws the trigger, opens the menu and places the title.

type Point = { x: number; y: number };

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const frame = (page: Page, groupId: string) =>
  page.locator(`[data-slot='workflow-builder-group'][data-group-id='${groupId}']`);
const trigger = (page: Page, groupId: string) =>
  page.locator(`[data-slot='workflow-builder-group-menu-trigger'][data-group-id='${groupId}']`);
const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");

async function shoot(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}-${testInfo.project.name}.png`);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: "image/png" });
}

async function open(page: Page) {
  await page.goto("/?example=collapsible-groups");
  await expect(frame(page, "enrichment")).toBeVisible();
}

/** Whether `box` lies inside the canvas surface's visible rectangle. */
async function insideSurface(
  page: Page,
  box: { x: number; y: number; width: number; height: number },
) {
  const visible = (await surface(page).boundingBox())!;
  return (
    box.x >= visible.x - 1 &&
    box.y >= visible.y - 1 &&
    box.x + box.width <= visible.x + visible.width + 1 &&
    box.y + box.height <= visible.y + visible.height + 1
  );
}

async function expectMenuInView(page: Page) {
  const box = (await page.getByRole("menu").boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
}

async function touch(
  session: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd",
  points: Point[] = [],
) {
  await session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
}

/** A point on the empty canvas: no node, group, connection, control or minimap under it. */
async function emptyCanvasPoint(page: Page): Promise<Point> {
  return page.evaluate(() => {
    const element = document.querySelector("[data-slot='workflow-builder-surface']")!;
    const rect = element.getBoundingClientRect();
    for (let y = rect.bottom - 24; y > rect.top + 24; y -= 16) {
      for (let x = rect.left + 24; x < rect.right - 24; x += 16) {
        const hit = document.elementFromPoint(x, y);
        if (
          hit &&
          element.contains(hit) &&
          !hit.closest(
            "[data-slot='workflow-builder-node'], [data-slot='workflow-builder-group'], [data-slot='workflow-builder-edge-hit'], [data-slot='workflow-builder-minimap'], button",
          )
        ) {
          return { x, y };
        }
      }
    }
    throw new Error("No empty canvas point");
  });
}

test("the frame and card menus rename, collapse, expand and ungroup", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Mouse and keyboard run on desktop");
  await page.setViewportSize({ width: 1400, height: 1000 });
  await open(page);
  await expect(trigger(page, "enrichment")).toHaveAttribute("aria-haspopup", "menu");

  // The trigger on the expanded frame: opening selects the group.
  await trigger(page, "enrichment").click();
  const menu = page.getByRole("menu", { name: "Enrichment" });
  await expect(menu).toBeVisible();
  await expect(frame(page, "enrichment")).toHaveAttribute("data-selected", "true");
  await expect(trigger(page, "enrichment")).toHaveAttribute("aria-expanded", "true");
  await shoot(page, testInfo, "frame-menu");

  // Rename: the host's field takes the title's place on the frame and focus.
  await menu.getByRole("menuitem", { name: "Rename" }).click();
  const field = page.getByRole("textbox", { name: "Enrichment group name" });
  await expect(field).toBeFocused();
  await shoot(page, testInfo, "rename-field");
  await field.fill("Signals");
  await page.keyboard.press("Enter");
  await expect(frame(page, "enrichment")).toHaveAttribute("aria-label", "Signals");
  await expect(field).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(frame(page, "enrichment")).toHaveAttribute("aria-label", "Enrichment");

  // A right-click on the frame (its padding, outside every node) opens it at the press point.
  const frameBox = (await frame(page, "enrichment").boundingBox())!;
  const press = { x: frameBox.x + 6, y: frameBox.y + frameBox.height / 2 };
  await page.mouse.click(press.x, press.y, { button: "right" });
  const pressMenu = (await page.getByRole("menu").boundingBox())!;
  expect(Math.abs(pressMenu.x - press.x)).toBeLessThanOrEqual(8);
  await page.getByRole("menuitem", { name: "Collapse" }).click();
  await expect(frame(page, "enrichment")).toHaveAttribute("data-collapsed", "true");

  // Keyboard on the focused card: Shift+F10 opens it, Escape returns focus to the card.
  await frame(page, "enrichment").focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  await shoot(page, testInfo, "card-menu");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(frame(page, "enrichment")).toBeFocused();
  await page.keyboard.press("ContextMenu");
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Expand" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(frame(page, "enrichment")).not.toHaveAttribute("data-collapsed", "true");

  // Tab reaches the trigger after the frame and its toggle; Enter opens the menu from it.
  await frame(page, "enrichment").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(trigger(page, "enrichment")).toBeFocused();
  const results = await new AxeBuilder({ page })
    .include("[data-slot='workflow-builder']")
    .analyze();
  expect(
    results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    ),
  ).toEqual([]);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger(page, "enrichment")).toBeFocused();

  // Smaller zooms: the trigger still opens the menu, and Ungroup is one undoable step.
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  for (let step = 0; step < 2; step += 1) {
    await zoomOut.click();
    await trigger(page, "reporting").click();
    await expect(page.getByRole("menu", { name: "Reporting" })).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await shoot(page, testInfo, "zoomed-out");
  await trigger(page, "reporting").click();
  await page.getByRole("menuitem", { name: "Ungroup" }).click();
  await expect(frame(page, "reporting")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(frame(page, "reporting")).toBeVisible();
});

test("the keyboard opens the menu in view when the trigger is scrolled away", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Keyboard runs on desktop");
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page);
  // Pan the frame's right end, and with it the trigger, out of the visible canvas.
  const from = await emptyCanvasPoint(page);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 260, from.y, { steps: 10 });
  await page.mouse.up();
  expect(await insideSurface(page, (await trigger(page, "reporting").boundingBox())!)).toBe(false);

  await frame(page, "reporting").evaluate((element) =>
    (element as HTMLElement).focus({ preventScroll: true }),
  );
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menu", { name: "Reporting" })).toBeVisible();
  await expectMenuInView(page);
  const anchor = (await page.getByRole("menu").boundingBox())!;
  const visible = (await surface(page).boundingBox())!;
  expect(anchor.x).toBeLessThanOrEqual(visible.x + visible.width);
  await shoot(page, testInfo, "keyboard-anchor");
});

test("touch: a long-press opens the menu on a group wider than the screen", async ({
  page,
  context,
}, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Requires a touchscreen context");
  await open(page);
  const session = await context.newCDPSession(page);
  await surface(page).scrollIntoViewIfNeeded();

  // Pan with one finger until the frame's title is on screen; its trigger stays off screen.
  const header = frame(page, "enrichment").locator("[data-slot='workflow-builder-group-header']");
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const box = (await header.boundingBox())!;
    if (await insideSurface(page, box)) break;
    const visible = (await surface(page).boundingBox())!;
    const from = await emptyCanvasPoint(page);
    const dx = visible.x + 24 - box.x;
    const dy = Math.max(-120, Math.min(120, visible.y + 48 - box.y));
    await touch(session, "touchStart", [from]);
    for (let step = 1; step <= 10; step += 1) {
      await touch(session, "touchMove", [
        { x: from.x + (dx * step) / 10, y: from.y + (dy * step) / 10 },
      ]);
    }
    await touch(session, "touchEnd");
  }
  const headerBox = (await header.boundingBox())!;
  expect(await insideSurface(page, headerBox)).toBe(true);
  const frameBox = (await frame(page, "enrichment").boundingBox())!;
  const visible = (await surface(page).boundingBox())!;
  expect(frameBox.width).toBeGreaterThan(visible.width);
  expect(await insideSurface(page, (await trigger(page, "enrichment").boundingBox())!)).toBe(false);

  // A long-press on the visible title opens the menu there, in view.
  const at = { x: headerBox.x + headerBox.width / 2, y: headerBox.y + headerBox.height / 2 };
  await touch(session, "touchStart", [at]);
  await page.waitForTimeout(700);
  await touch(session, "touchEnd");
  await expect(page.getByRole("menu", { name: "Enrichment" })).toBeVisible();
  await expectMenuInView(page);
  await shoot(page, testInfo, "long-press-menu");
  // Holding still moved nothing.
  const after = (await frame(page, "enrichment").boundingBox())!;
  expect(Math.abs(after.x - frameBox.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.y - frameBox.y)).toBeLessThanOrEqual(1);

  await page.getByRole("menuitem", { name: "Collapse" }).tap();
  await expect(frame(page, "enrichment")).toHaveAttribute("data-collapsed", "true");

  // The card's own trigger, tapped, opens the same menu.
  await trigger(page, "enrichment").scrollIntoViewIfNeeded();
  await trigger(page, "enrichment").tap();
  await expect(page.getByRole("menu", { name: "Enrichment" })).toBeVisible();
  await expectMenuInView(page);
  await page.getByRole("menuitem", { name: "Expand" }).tap();
  await expect(frame(page, "enrichment")).not.toHaveAttribute("data-collapsed", "true");
});
