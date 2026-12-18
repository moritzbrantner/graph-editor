// oxlint-disable no-await-in-loop -- pointer and touch gestures are dispatched in order.
import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";

// A press inside an overlay the canvas opens is the overlay's (#214): the node menu, the Edge menu
// and a host popover in a node body (all three portaled out of the canvas), a minimized node's
// port bundle (a popover inside the node) and the node finder. Each item activates by click or
// tap, and the press never pans, never draws a marquee and never clears the selection.

type Point = { x: number; y: number };
type OverlayState = {
  actions: string[];
  selection: string[];
  viewport: { x: number; y: number; zoom: number };
  edges: number;
};

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const node = (page: Page, nodeId: string) =>
  page.locator(`[data-slot='workflow-builder-node'][data-node-id='${nodeId}']`);
const marquee = (page: Page) => page.locator("[data-slot='workflow-builder-marquee']");

async function overlayState(page: Page): Promise<OverlayState> {
  return JSON.parse((await page.getByLabel("Overlay state").textContent()) ?? "{}");
}

const surfaceScroll = (page: Page) =>
  surface(page).evaluate((element) => ({ left: element.scrollLeft, top: element.scrollTop }));

async function center(locator: Locator): Promise<Point> {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function touch(
  session: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd",
  points: Point[] = [],
) {
  await session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
}

/**
 * Activates `target` the way a person would: a click, or a tap with one finger. A mouse press
 * also wanders a few pixels before the release, which is where a press the canvas took would pan
 * (or draw a marquee) instead of clicking.
 */
async function press(page: Page, target: Locator, session: CDPSession | null) {
  const point = await center(target);
  if (session) {
    await touch(session, "touchStart", [point]);
    await touch(session, "touchEnd");
    return;
  }
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  // Within the click tolerance, so a port still clicks; a pan follows every pixel.
  for (const dx of [1, 2]) await page.mouse.move(point.x + dx, point.y + 1);
  // The canvas would have panned by now; the marquee shows while the pointer is still down.
  await expect(marquee(page)).toHaveCount(0);
  await page.mouse.up();
}

/** Opens the Edge menu: a right-click, or a touch long-press. */
async function openEdgeMenu(page: Page, session: CDPSession | null) {
  const point = await page
    .locator("[data-slot='workflow-builder-edge-hit'][data-edge-id='source-target']")
    .evaluate((element) => {
      const path = element as SVGPathElement;
      const local = path.getPointAtLength(path.getTotalLength() * 0.5);
      const matrix = path.getScreenCTM()!;
      return {
        x: matrix.a * local.x + matrix.c * local.y + matrix.e,
        y: matrix.b * local.x + matrix.d * local.y + matrix.f,
      };
    });
  if (session) {
    await touch(session, "touchStart", [point]);
    await page.waitForTimeout(700);
    await touch(session, "touchEnd");
  } else {
    await page.mouse.click(point.x, point.y, { button: "right" });
  }
}

/**
 * Every overlay case shares one path: open it, press the item, check the item's action ran and
 * the canvas state the press must not touch. A further overlay is one more entry.
 */
const overlays: {
  name: string;
  /** Selects what the case starts from, so a cleared selection shows. */
  select: (page: Page, session: CDPSession | null) => Promise<void>;
  open: (page: Page, session: CDPSession | null) => Promise<Locator>;
  expectAction: (state: OverlayState) => void;
  /** The finder brings the found node into view: its viewport change is the action. */
  movesViewport?: boolean;
}[] = [
  {
    name: "node menu",
    select: (page, session) =>
      press(
        page,
        node(page, "source").getByRole("button", { name: "Source", exact: true }),
        session,
      ),
    open: async (page, session) => {
      await press(page, page.getByRole("button", { name: "Open Source menu" }), session);
      return page.getByRole("menuitem", { name: "Inspect Source" });
    },
    expectAction: (state) => expect(state.actions).toEqual(["node:source"]),
  },
  {
    name: "connection menu",
    select: (page, session) =>
      press(
        page,
        node(page, "target").getByRole("button", { name: "Target", exact: true }),
        session,
      ),
    open: async (page, session) => {
      await openEdgeMenu(page, session);
      return page.getByRole("menuitem", { name: "Inspect connection" });
    },
    expectAction: (state) => expect(state.actions).toEqual(["edge:source-target"]),
  },
  {
    name: "host popover in a node body",
    select: (page, session) =>
      press(
        page,
        node(page, "source").getByRole("button", { name: "Source", exact: true }),
        session,
      ),
    open: async (page, session) => {
      await press(page, page.getByRole("button", { name: "Options" }), session);
      return page.getByRole("button", { name: "Apply option" });
    },
    expectAction: (state) => expect(state.actions).toEqual(["popover:target"]),
  },
  {
    name: "port bundle list",
    // Click-to-connect from the source output; the bundled input completes it.
    select: async (page, session) => {
      await press(
        page,
        node(page, "target").getByRole("button", { name: "Target", exact: true }),
        session,
      );
      await press(page, node(page, "source").locator("[data-slot='workflow-node-port']"), session);
    },
    open: async (page, session) => {
      await press(page, page.getByRole("button", { name: "Bundle · 3 inputs" }), session);
      return page.getByRole("button", { name: "Bundle Second" });
    },
    expectAction: (state) => expect(state.edges).toBe(2),
  },
  {
    name: "node finder",
    select: (page, session) =>
      press(
        page,
        node(page, "source").getByRole("button", { name: "Source", exact: true }),
        session,
      ),
    open: async (page) => {
      await page.getByRole("button", { name: "Open finder" }).click();
      await page.getByRole("combobox", { name: "Find node" }).fill("Bundle");
      return page.getByRole("option", { name: /Bundle/ });
    },
    expectAction: (state) => expect(state.selection).toEqual(["bundle"]),
    movesViewport: true,
  },
];

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.goto("/?fixture=overlay-press");
  await expect(page.locator("[data-slot='workflow-builder-node']")).toHaveCount(3);
});

for (const overlay of overlays) {
  test(`an item in the ${overlay.name} activates by click or tap`, async ({
    page,
    context,
  }, testInfo) => {
    const session = isMobileProject(testInfo.project.name)
      ? await context.newCDPSession(page)
      : null;
    await overlay.select(page, session);
    const item = await overlay.open(page, session);
    await expect(item).toBeVisible();
    const before = await overlayState(page);
    const scrollBefore = await surfaceScroll(page);

    await press(page, item, session);

    await expect(async () => overlay.expectAction(await overlayState(page))).toPass();
    await expect(item).toBeHidden();
    await expect(marquee(page)).toHaveCount(0);
    const after = await overlayState(page);
    if (!overlay.movesViewport) {
      // Neither panned nor cleared: the selection the overlay opened over is still there.
      expect(after.viewport).toEqual(before.viewport);
      expect(await surfaceScroll(page)).toEqual(scrollBefore);
      expect(after.selection).toEqual(before.selection);
      expect(after.selection.length).toBeGreaterThan(0);
    }
  });
}
