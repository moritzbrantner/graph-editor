// oxlint-disable no-await-in-loop -- gestures run strictly in sequence
import { expect, test, type Page } from "@playwright/test";

/**
 * Semantic zoom (#160) in the browser: detail levels draw less at low zoom while node boxes, port
 * anchors and edge paths stay where they are; zoom stays anchored; focus, selection and
 * connection targeting keep working at overview; levels never edit the document.
 */

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

type FixtureState = {
  viewport: { x: number; y: number; zoom: number };
  selected: string[];
  edges: string[];
  levels: string[];
  documentEdits: number;
};

async function open(page: Page, query = "") {
  await page.goto(`/?fixture=semantic-zoom${query ? `&${query}` : ""}`);
  await expect(page.locator("[data-slot='workflow-builder-edge']")).toHaveCount(6);
}

async function state(page: Page): Promise<FixtureState> {
  return JSON.parse((await page.getByLabel("Semantic zoom state").textContent()) ?? "{}");
}

const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const node = (page: Page, id: string) =>
  page.locator(`[data-slot='workflow-builder-node'][data-node-id='${id}']`);

/** Node boxes in graph coordinates, edge paths, and the rendered port count. */
async function readFrame(page: Page) {
  return page.evaluate(() => {
    const viewport = document.querySelector<HTMLElement>(
      "[data-slot='workflow-builder-viewport']",
    )!;
    const origin = viewport.getBoundingClientRect();
    const zoom = Number(viewport.style.getPropertyValue("--graph-canvas-zoom"));
    const boxes: Record<string, number[]> = {};
    for (const element of document.querySelectorAll<HTMLElement>(
      "[data-slot='workflow-builder-node']",
    )) {
      const box = element.getBoundingClientRect();
      boxes[element.dataset.nodeId!] = [
        (box.left - origin.left) / zoom,
        (box.top - origin.top) / zoom,
        box.width / zoom,
        box.height / zoom,
      ];
    }
    const paths = Object.fromEntries(
      [...document.querySelectorAll<SVGPathElement>("[data-slot='workflow-builder-edge']")].map(
        (path) => [
          path.closest("g")?.querySelector("[data-edge-id]")?.getAttribute("data-edge-id"),
          path.getAttribute("d"),
        ],
      ),
    );
    return {
      zoom,
      boxes,
      paths,
      ports: document.querySelectorAll("[data-slot='workflow-node-port']").length,
      level: document.querySelector<HTMLElement>("[data-slot='workflow-builder-surface']")!.dataset
        .detailLevel,
    };
  });
}

function expectSameGeometry(
  actual: Awaited<ReturnType<typeof readFrame>>,
  expected: Awaited<ReturnType<typeof readFrame>>,
) {
  expect(actual.paths).toEqual(expected.paths);
  expect(Object.keys(actual.boxes)).toEqual(Object.keys(expected.boxes));
  for (const [id, box] of Object.entries(expected.boxes)) {
    actual.boxes[id]!.forEach((value, index) =>
      expect(value, `${id}[${index}]`).toBeCloseTo(box[index]!, 0),
    );
  }
}

async function zoomByToolbar(page: Page, direction: "in" | "out", steps: number) {
  const button = page.getByRole("button", { name: direction === "in" ? "Zoom in" : "Zoom out" });
  for (let step = 0; step < steps; step += 1) {
    const before = (await state(page)).viewport.zoom;
    await button.click();
    await expect.poll(async () => (await state(page)).viewport.zoom).not.toBe(before);
  }
}

async function shoot(page: Page, testInfo: import("@playwright/test").TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}.png`);
  await page.locator("main").screenshot({ path });
  await testInfo.attach(name, { path, contentType: "image/png" });
}

test("each level draws less while boxes, anchors and edges stay put", async ({
  page,
}, testInfo) => {
  await open(page);
  const full = await readFrame(page);
  expect(full.level).toBe("full");
  expect(full.ports).toBeGreaterThan(0);
  await expect(page.getByLabel("Filter rows threshold")).toBeVisible();
  await expect(page.locator("[data-slot='fixture-port-content']")).toHaveCount(2);
  await shoot(page, testInfo, `full-${testInfo.project.name}`);

  // Labels and ports: inline settings leave, their reserved space stays.
  await zoomByToolbar(page, "out", 3);
  const labels = await readFrame(page);
  expect(labels.level).toBe("labels");
  expect(labels.ports).toBe(full.ports);
  await expect(page.getByLabel("Filter rows threshold")).toHaveCount(0);
  await expect(page.locator("[data-slot='fixture-port-content']")).toHaveCount(0);
  await expect(node(page, "filter").locator("[data-detail-placeholder]")).toHaveCount(1);
  await expect(page.locator("[data-slot='workflow-builder-detail-level']")).toHaveText(
    "Labels and ports",
  );
  expectSameGeometry(labels, full);
  await shoot(page, testInfo, `labels-${testInfo.project.name}`);

  // Overview: identity, status and structure; ports are described, not drawn.
  await zoomByToolbar(page, "out", 3);
  const overview = await readFrame(page);
  expect(overview.level).toBe("overview");
  expect(overview.ports).toBe(0);
  expectSameGeometry(overview, full);
  await expect(page.locator("[data-slot='workflow-builder-detail-level']")).toHaveText("Overview");
  const validate = node(page, "validate").getByRole("button", { name: "Validate" });
  await expect(validate).toHaveAttribute(
    "aria-description",
    "Inputs: Rows. Outputs: Report. Status: error",
  );
  await expect(node(page, "validate").locator("[data-slot='graph-node-status-dot']")).toBeVisible();
  // The label and edge strokes keep a readable size on screen.
  const legibility = await page.evaluate(() => {
    const label = document.querySelector<HTMLElement>(
      "[data-node-id='filter'] [data-slot='workflow-node-select'] div",
    )!;
    const edge = document.querySelector<SVGPathElement>("[data-slot='workflow-builder-edge']")!;
    return {
      labelHeight: label.getBoundingClientRect().height,
      stroke: Number.parseFloat(getComputedStyle(edge).strokeWidth),
    };
  });
  expect(legibility.labelHeight).toBeGreaterThanOrEqual(12);
  expect(legibility.stroke * overview.zoom).toBeGreaterThanOrEqual(1.9);
  await shoot(page, testInfo, `overview-${testInfo.project.name}`);

  // Back to full detail: everything returns where it was, and zooming never edited the document.
  await zoomByToolbar(page, "in", 6);
  const restored = await readFrame(page);
  expect(restored.level).toBe("full");
  expectSameGeometry(restored, full);
  await expect(page.getByLabel("Filter rows threshold")).toBeVisible();
  const finalState = await state(page);
  expect(finalState.documentEdits).toBe(0);
  expect(finalState.levels).toEqual(["labels", "overview", "labels", "full"]);
});

test("before #160 for comparison: semanticZoom off draws full detail at every zoom", async ({
  page,
}, testInfo) => {
  await open(page, "semanticZoom=off&zoom=0.4");
  const frame = await readFrame(page);
  expect(frame.level).toBe("full");
  expect(frame.ports).toBeGreaterThan(0);
  await shoot(page, testInfo, `overview-before-${testInfo.project.name}`);
});

test("ctrl+wheel zoom stays anchored at the pointer across levels", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Wheel zoom runs on desktop");
  await open(page);
  const filter = node(page, "filter");
  const start = (await filter.boundingBox())!;
  const pointer = { x: start.x + start.width * 0.3, y: start.y + start.height * 0.25 };
  const fraction = { x: 0.3, y: 0.25 };
  await page.mouse.move(pointer.x, pointer.y);
  const levels: string[] = [];
  for (const deltaY of [
    100, 100, 100, 100, 100, 100, 100, -100, -100, -100, -100, -100, -100, -100,
  ]) {
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, deltaY);
    await page.keyboard.up("Control");
    await expect.poll(async () => (await readFrame(page)).zoom).not.toBe(0);
    const box = (await filter.boundingBox())!;
    // The graph point under the pointer stays under it (to a pixel).
    expect(Math.abs(box.x + box.width * fraction.x - pointer.x)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(box.y + box.height * fraction.y - pointer.y)).toBeLessThanOrEqual(1.5);
    levels.push((await readFrame(page)).level!);
  }
  expect(levels).toContain("overview");
  expect(levels.at(-1)).toBe("full");
  // Monotonic transitions: out to overview, then back to full, never flipping in between.
  const transitions = levels.filter((level, index) => level !== levels[index - 1]);
  expect(transitions).toEqual(["full", "labels", "overview", "labels", "full"]);
  expect((await state(page)).documentEdits).toBe(0);
});

test("connection targeting at overview reveals the hovered node's ports", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Pointer drags run on desktop");
  await open(page, "zoom=0.4");
  expect((await readFrame(page)).level).toBe("overview");

  // Focusing a node reveals it in full: its ports can start a connection.
  await node(page, "load").getByRole("button", { name: "Load dataset" }).click();
  const output = page.getByRole("button", { name: "Start Load dataset Schema" });
  await expect(output).toBeVisible();
  await expect(node(page, "load")).toHaveAttribute("data-detail-level", "full");

  const from = (await output.boundingBox())!;
  const target = (await node(page, "filter").boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height * 0.6, { steps: 6 });
  // The hovered overview node shows its ports; the drag then targets one.
  await expect(node(page, "filter")).toHaveAttribute("data-detail-level", "labels");
  const input = page.getByRole("button", { name: "Connect to Filter rows Schema" });
  const to = (await input.boundingBox())!;
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await state(page)).edges.length).toBe(7);
  // The gesture is over: the target returns to the canvas level.
  await expect(node(page, "filter")).toHaveAttribute("data-detail-level", "overview");
});

test("touch: tap a node to reveal it, then connect by taps at overview", async ({
  page,
}, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Touch taps run on mobile");
  await open(page, "zoom=0.4");
  await node(page, "load").getByRole("button", { name: "Load dataset" }).tap();
  await expect(node(page, "load")).toHaveAttribute("data-detail-level", "full");
  await expect.poll(async () => (await state(page)).selected).toEqual(["load"]);
  await page.getByRole("button", { name: "Start Load dataset Schema" }).tap();
  // The pending source keeps its ports; the target reveals its own when tapped.
  await node(page, "filter").getByRole("button", { name: "Filter rows" }).tap();
  await expect(node(page, "filter")).toHaveAttribute("data-detail-level", "full");
  await expect(node(page, "load")).not.toHaveAttribute("data-detail-level", "overview");
  await page.getByRole("button", { name: "Connect to Filter rows Schema" }).tap();
  await expect.poll(async () => (await state(page)).edges.length).toBe(7);
});

test("keyboard: focus stays visible at overview, and fit view returns to the same place", async ({
  page,
}) => {
  await open(page, "zoom=0.4");
  // Tab into the graph: the focused overview node reveals in full with a visible focus ring.
  let focusedNode: string | undefined;
  for (let step = 0; step < 20 && !focusedNode; step += 1) {
    await page.keyboard.press("Tab");
    focusedNode = await page.evaluate(
      () =>
        document.activeElement?.closest<HTMLElement>("[data-slot='workflow-builder-node']")?.dataset
          .nodeId,
    );
  }
  expect(focusedNode).toBeDefined();
  await expect(node(page, focusedNode!)).toHaveAttribute("data-detail-level", "full");
  const outline = await node(page, focusedNode!)
    .locator("[data-slot='workflow-node']")
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
    });
  expect(outline.style).toBe("solid");
  // At least 2 screen pixels at zoom 0.4.
  expect(outline.width * 0.4).toBeGreaterThanOrEqual(1.9);
  // The next Tab reaches the revealed node's own controls.
  await page.keyboard.press("Tab");
  const inNode = await page.evaluate(
    () =>
      document.activeElement?.closest<HTMLElement>("[data-slot='workflow-builder-node']")?.dataset
        .nodeId,
  );
  expect(inNode).toBe(focusedNode);

  // Fit view, then step back in: the middle of the view stays on the same graph point (each
  // of the four steps rounds the translation to a whole pixel).
  await zoomByToolbar(page, "in", 6);
  const before = (await state(page)).viewport;
  await page.getByRole("button", { name: "Fit view" }).click();
  await expect.poll(async () => (await state(page)).viewport).not.toEqual(before);
  // Fit view fits the visible surface (#206), so its zoom, and the detail level drawn at it,
  // depend on the device: a phone fits at the minimum zoom, a desktop closer in.
  const fitted = (await state(page)).viewport;
  expect(fitted.zoom).toBeLessThan(before.zoom);
  const box = (await surface(page).boundingBox())!;
  const middle = await surface(page).evaluate((element) => ({
    x: element.clientWidth / 2,
    y: element.clientHeight / 2,
  }));
  const graphMiddle = {
    x: (middle.x - fitted.x) / fitted.zoom,
    y: (middle.y - fitted.y) / fitted.zoom,
  };
  await zoomByToolbar(page, "in", 4);
  const zoomed = (await state(page)).viewport;
  expect(zoomed.zoom).toBeGreaterThan(fitted.zoom);
  await expect(surface(page)).not.toHaveAttribute("data-detail-level", "overview");
  expect(Math.abs(zoomed.x + graphMiddle.x * zoomed.zoom - middle.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(zoomed.y + graphMiddle.y * zoomed.zoom - middle.y)).toBeLessThanOrEqual(2);
  expect(box.width).toBeGreaterThan(0);
  expect((await state(page)).documentEdits).toBe(0);
});

test("a selected node keeps a ring of at least 3 screen pixels at overview (#242)", async ({
  page,
}) => {
  await open(page, "zoom=0.4");
  await node(page, "load").getByRole("button", { name: "Load dataset" }).click();
  await expect.poll(async () => (await state(page)).selected).toEqual(["load"]);
  // Focus and hover reveal a node in full; without them the selected node is back at overview.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(1, 1);
  const shell = node(page, "load").locator("[data-slot='workflow-node']");
  await expect(shell).toHaveAttribute("data-detail-level", "overview");
  await expect(shell).toHaveAttribute("data-selected", "true");
  // A ring whose color the stylesheet does not define computes to `none`.
  const ring = await shell.evaluate((element) => getComputedStyle(element).boxShadow);
  expect(ring).not.toBe("none");
  const spread = Number.parseFloat(ring.split(" ").at(-1)!);
  expect(spread * 0.4).toBeGreaterThanOrEqual(2.9);
});
