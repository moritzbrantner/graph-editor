// oxlint-disable no-await-in-loop -- key presses and pointer gestures are dispatched in order.
// Hosted playground dogfooding of the shared settings and input-bindings packages (#100).
//
// S1 One shared setting (read-only canvas, settings-browser user scope) feeds GraphWorkbench's
//    `readOnly` prop: a node drags while editable and stays put while read-only, across a reload
//    and across a change of the selected example graph.
// S2 A remapped shell shortcut (input-bindings runtime + portable profile) dispatches after the
//    preferences panel closes and survives a reload; while the panel is open, including while the
//    recorder captures keys, no shell command dispatches.
// S3 Shell shortcuts never take keys from text entry, and canvas-owned Delete still deletes.
// S4 A shell binding remapped onto a key the canvas handles never double-fires: the canvas
//    consumes the key and the shell runtime skips it; only a key the canvas left alone dispatches.
// S5 Malformed persisted state falls back to defaults without breaking the playground.
// S6 The large-graph fixture stays a bare canvas without the shell runtime.
// S7 The Appearance preference switches the Studio light and dark tokens and survives a reload.
//
// Dispatch counts are read from `main[data-shell-dispatches]`, which the playground increments
// once per shell command the runtime dispatches.
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

const settingsKey = "moritzbrantner.graph-editor.examples.shared-settings.v1";
const bindingsKey = "moritzbrantner.graph-editor.examples.input-bindings.v1";

const shell = (page: Page) => page.locator("main[data-shell-dispatches]");
const dispatches = async (page: Page) =>
  Number(await shell(page).getAttribute("data-shell-dispatches"));
const nodes = (page: Page) => page.locator("[data-slot='workflow-builder-node']");
const tab = (page: Page, name: "Workflow" | "Diagrams") =>
  page.getByRole("navigation", { name: "Examples" }).getByRole("link", { name });

async function waitForPlayground(page: Page) {
  await expect(nodes(page).first()).toBeVisible();
  await expect(shell(page)).toHaveAttribute("data-preferences-ready", "true");
}

async function openFresh(page: Page) {
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await waitForPlayground(page);
}

async function openPreferences(page: Page) {
  await page.getByRole("button", { name: "Preferences", exact: true }).click();
  const panel = page.getByRole("region", { name: "Playground preferences" });
  await expect(panel).toBeVisible();
  return panel;
}

async function closePreferences(page: Page) {
  await page.getByRole("button", { name: "Close preferences" }).click();
  await expect(page.getByRole("region", { name: "Playground preferences" })).toBeHidden();
}

/** The id of a node whose header is on screen and not covered by chrome. */
async function uncoveredNodeId(page: Page) {
  // On narrow screens the canvas starts below the playground header.
  await page.locator("[data-slot='workflow-builder-surface']").scrollIntoViewIfNeeded();
  const id = await page.evaluate(() => {
    for (const node of document.querySelectorAll<HTMLElement>(
      "[data-slot='workflow-builder-node']",
    )) {
      const box = node.getBoundingClientRect();
      const x = box.left + Math.min(48, box.width / 3);
      const y = box.top + 12;
      if (x < 0 || y < 0 || x + 80 > window.innerWidth || y + 60 > window.innerHeight) {
        continue;
      }
      if (node.contains(document.elementFromPoint(x, y))) {
        return node.dataset.nodeId ?? null;
      }
    }
    return null;
  });
  if (!id) {
    throw new Error("no uncovered node to drag");
  }
  return id;
}

const nodePosition = (node: Locator) =>
  node.evaluate((element) => {
    const style = getComputedStyle(element);
    return { x: Number.parseFloat(style.left), y: Number.parseFloat(style.top) };
  });

/** Drags a node by its header and returns how far its document position moved. */
async function dragNode(page: Page, node: Locator, dx: number, dy: number) {
  // Header buttons scroll a narrow page back up; bring the canvas back first.
  await page.locator("[data-slot='workflow-builder-surface']").scrollIntoViewIfNeeded();
  const before = await nodePosition(node);
  const box = await node.boundingBox();
  if (!box) {
    throw new Error("node must be visible");
  }
  const x = box.x + Math.min(48, box.width / 3);
  const y = box.y + 12;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
  // Let a committed move render before measuring.
  await page.waitForTimeout(150);
  const after = await nodePosition(node);
  return Math.abs(after.x - before.x) + Math.abs(after.y - before.y);
}

const readOnlySwitch = (panel: Locator) => panel.getByRole("switch", { name: /Read-only canvas/ });

/**
 * Records `keys` one at a time in the bindings recorder, clearing each capture before the next,
 * and saves the last one as the action's single-key binding.
 */
async function remap(page: Page, panel: Locator, actionTitle: string, keys: readonly string[]) {
  const row = panel.getByRole("row").filter({ hasText: actionTitle });
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  const recorder = panel.getByLabel(/Shortcut recorder/);
  const clear = panel.getByRole("button", { name: "Clear", exact: true }).first();
  await clear.click();
  for (const key of keys) {
    await recorder.focus();
    await page.keyboard.press(key);
    await expect(recorder).toContainText(key);
    if (key !== keys.at(-1)) {
      await clear.click();
    }
  }
  await panel.getByRole("button", { name: "Save", exact: true }).click();
  await expect(row).toContainText(keys.at(-1)!);
  // One stroke, not a key sequence such as "F9 then F4".
  await expect(row).not.toContainText(" then ");
  return row;
}

function record(testInfo: TestInfo, expected: string, observed: readonly string[]) {
  testInfo.annotations.push({
    type: "shell dispatches",
    description: `expected ${expected}; observed ${observed.join("; ")}`,
  });
}

test("S1 the shared read-only setting locks node dragging across examples and reloads", async ({
  page,
}, testInfo) => {
  await openFresh(page);
  const graph = page.getByLabel("Graph");
  await expect(graph).toHaveValue("lead-routing");
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  const readOnlyButton = page.getByRole("button", { name: "Read only", exact: true });
  await expect(readOnlyButton).toHaveAttribute("aria-pressed", "false");

  // Editable canvas: GraphCanvas owns the node drag and moves the node.
  let node = page.locator(
    `[data-slot='workflow-builder-node'][data-node-id='${await uncoveredNodeId(page)}']`,
  );
  expect(await dragNode(page, node, 60, 40)).toBeGreaterThan(20);

  let panel = await openPreferences(page);
  await expect(readOnlySwitch(panel)).toBeEnabled();
  await expect(readOnlySwitch(panel)).not.toBeChecked();
  await readOnlySwitch(panel).click();
  await expect(readOnlySwitch(panel)).toBeChecked();
  await closePreferences(page);
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "true");
  await expect(readOnlyButton).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate((key) => window.localStorage.getItem(key), settingsKey)).toContain(
    "graph.canvas.readOnly",
  );
  expect(await dragNode(page, node, 60, 40)).toBeLessThan(2);

  // Selecting another example keeps the preference: its canvas is read-only too. The first drag
  // edited the graph, so the playground asks before replacing it.
  page.once("dialog", (dialog) => void dialog.accept());
  await graph.selectOption("data-pipeline");
  await expect(graph).toHaveValue("data-pipeline");
  await expect(page.getByRole("button", { name: "Events ingested", exact: true })).toBeVisible();
  node = page.locator(
    `[data-slot='workflow-builder-node'][data-node-id='${await uncoveredNodeId(page)}']`,
  );
  expect(await dragNode(page, node, 60, 40)).toBeLessThan(2);

  // The address holds the open graph, so a reload shows it again.
  await page.reload();
  await waitForPlayground(page);
  await expect(graph).toHaveValue("data-pipeline");
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "true");
  await expect(readOnlyButton).toHaveAttribute("aria-pressed", "true");
  node = page.locator(
    `[data-slot='workflow-builder-node'][data-node-id='${await uncoveredNodeId(page)}']`,
  );
  expect(await dragNode(page, node, 60, 40)).toBeLessThan(2);

  panel = await openPreferences(page);
  await expect(readOnlySwitch(panel)).toBeChecked();
  await expect(panel.getByRole("link", { name: "Workflow Editor" })).toHaveAttribute(
    "href",
    "https://moritzbrantner.github.io/workflow-editor/",
  );
  await expect(panel.getByRole("link", { name: "Timeline Editor" })).toHaveAttribute(
    "href",
    "https://moritzbrantner.github.io/timeline-editor/",
  );
  await panel.getByRole("button", { name: "Reset preferences" }).click();
  await expect(readOnlySwitch(panel)).not.toBeChecked();
  await closePreferences(page);
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  expect(await dragNode(page, node, 60, 40)).toBeGreaterThan(20);

  // No shell shortcut was pressed in this flow.
  expect(await dispatches(page)).toBe(0);
  record(testInfo, "0", [`${await dispatches(page)}`]);
});

test("S2 a remapped shell shortcut dispatches only after the panel closes and survives reload", async ({
  page,
  isMobile,
}, testInfo) => {
  await openFresh(page);
  const events: string[] = [];

  // Defaults: F9 shows the diagrams, F8 the workflow example. Expected 2 dispatches.
  await page.keyboard.press("F9");
  await expect(tab(page, "Diagrams")).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("F8");
  await expect(tab(page, "Workflow")).toHaveAttribute("aria-current", "page");
  expect(await dispatches(page)).toBe(2);
  events.push("F9 -> diagrams", "F8 -> workflow");

  const panel = await openPreferences(page);
  // The runtime is detached while the panel is open: expected 0 new dispatches.
  for (const key of ["F9", "F10", "F8"]) {
    await page.keyboard.press(key);
  }
  await expect(tab(page, "Workflow")).toHaveAttribute("aria-current", "page");
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  expect(await dispatches(page)).toBe(2);
  events.push("panel open: F9, F10, F8 -> none");

  // The recorder captures F9 and F4 for "Show diagram examples" without dispatching.
  await remap(page, panel, "Show diagram examples", ["F9", "F4"]);
  await expect(tab(page, "Workflow")).toHaveAttribute("aria-current", "page");
  expect(await dispatches(page)).toBe(2);
  events.push("recorder: F9, F4 -> none");
  if (!isMobile) {
    await panel.evaluate((element) => element.scrollTo({ top: 0 }));
    await page.screenshot({ path: testInfo.outputPath("playground-preferences.png") });
  }
  await closePreferences(page);

  // The old key no longer dispatches; the new one does. Expected 1 new dispatch.
  await page.keyboard.press("F9");
  await expect(tab(page, "Workflow")).toHaveAttribute("aria-current", "page");
  expect(await dispatches(page)).toBe(2);
  await page.keyboard.press("F4");
  await expect(tab(page, "Diagrams")).toHaveAttribute("aria-current", "page");
  expect(await dispatches(page)).toBe(3);
  events.push("after remap: F9 -> none", "F4 -> diagrams");

  const stored = JSON.parse(
    (await page.evaluate((key) => window.localStorage.getItem(key), bindingsKey)) ?? "null",
  );
  expect(stored).toMatchObject({ schemaVersion: 1, registryVersion: 1 });

  // Loads the page afresh at the workflow; a plain reload keeps the open diagrams.
  await page.goto("/");
  await waitForPlayground(page);
  expect(await dispatches(page)).toBe(0);
  await page.keyboard.press("F4");
  await expect(tab(page, "Diagrams")).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("F8");
  await expect(tab(page, "Workflow")).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("F9");
  await expect(tab(page, "Workflow")).toHaveAttribute("aria-current", "page");
  expect(await dispatches(page)).toBe(2);
  events.push("reload: F4 -> diagrams", "F8 -> workflow", "F9 -> none");
  record(testInfo, "2 defaults, 0 while open, 3 total after remap, 2 after reload", events);
});

test("S3 shell shortcuts leave text entry and canvas Delete alone", async ({
  page,
  isMobile,
}, testInfo) => {
  await openFresh(page);
  const events: string[] = [];

  // F10 toggles the shared read-only preference: 2 presses, 2 dispatches.
  await page.keyboard.press("F10");
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "true");
  await page.keyboard.press("F10");
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  expect(await dispatches(page)).toBe(2);
  events.push("F10 x2 -> 2 toggles");

  // Text entry keeps its keys: no dispatch while typing in the palette search.
  if (isMobile) {
    await page.getByRole("button", { name: "Show palette", exact: true }).click();
  }
  const search = page.getByPlaceholder("Search nodes").first();
  await search.focus();
  for (const key of ["F10", "F9", "F8"]) {
    await page.keyboard.press(key);
  }
  expect(await dispatches(page)).toBe(2);
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  await expect(tab(page, "Workflow")).toHaveAttribute("aria-current", "page");
  events.push("search focused: F10, F9, F8 -> none");
  await search.blur();
  if (isMobile) {
    await page.getByRole("button", { name: "Hide Palette", exact: true }).click();
  }

  // Canvas-owned Delete still removes the selected node while the shell runtime is attached.
  const count = await nodes(page).count();
  await page.getByRole("button", { name: "Lead created", exact: true }).click();
  await page.keyboard.press("Delete");
  await expect(nodes(page)).toHaveCount(count - 1);
  expect(await dispatches(page)).toBe(2);
  events.push("Delete on selected node -> canvas deletes, shell none");
  record(testInfo, "2", events);
});

test("S4 a shell binding remapped onto a canvas key never double-fires", async ({
  page,
}, testInfo) => {
  await openFresh(page);
  const events: string[] = [];

  // Remap "Toggle read-only canvas" onto Delete, a key the canvas owns.
  const panel = await openPreferences(page);
  await remap(page, panel, "Toggle read-only canvas", ["Delete"]);
  await closePreferences(page);

  const blur = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const count = await nodes(page).count();

  // A focused node: the canvas consumes Delete and the key never reaches the shell runtime.
  await page.getByRole("button", { name: "Lead created", exact: true }).click();
  await page.keyboard.press("Delete");
  await expect(nodes(page)).toHaveCount(count - 1);
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  expect(await dispatches(page)).toBe(0);
  events.push("Delete on a focused, selected node -> canvas deletes 1 node, shell 0");

  // A selection with focus outside the canvas: the workbench's document-level Delete hotkey
  // handles the key and prevents its default; the shell runtime on `window` skips it.
  await nodes(page).first().locator("[data-slot='workflow-node-select']").first().click();
  await expect(nodes(page).first()).toHaveAttribute("data-selected", "true");
  await blur();
  await page.keyboard.press("Delete");
  await expect(nodes(page)).toHaveCount(count - 2);
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  expect(await dispatches(page)).toBe(0);
  events.push("Delete with a selection, focus on body -> workbench deletes 1 node, shell 0");

  // With the canvas focused and nothing selected, the canvas still owns Delete: no dispatch.
  await page.locator("[data-slot='workflow-builder']").focus();
  await page.keyboard.press("Delete");
  await expect(nodes(page)).toHaveCount(count - 2);
  expect(await dispatches(page)).toBe(0);
  events.push("Delete on the focused canvas, nothing selected -> canvas consumes, shell 0");

  // Outside the canvas, with nothing to delete, no editor handler takes Delete: the shell does.
  await blur();
  await page.keyboard.press("Delete");
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "true");
  await expect(nodes(page)).toHaveCount(count - 2);
  expect(await dispatches(page)).toBe(1);
  events.push("Delete outside the canvas, nothing selected -> shell 1, canvas 0");
  record(testInfo, "0, 0, 0, then 1; never canvas and shell together", events);
});

test("S5 malformed stored preferences fall back to defaults", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.evaluate(
    ([settings, bindings]) => {
      window.localStorage.setItem(settings, "{not a snapshot");
      window.localStorage.setItem(bindings, JSON.stringify({ registryVersion: "x" }));
    },
    [settingsKey, bindingsKey],
  );
  await page.reload();
  await waitForPlayground(page);
  await expect(page.locator("[data-shell-status]")).toContainText("could not be restored");
  await expect(shell(page)).toHaveAttribute("data-canvas-read-only", "false");
  await page.keyboard.press("F9");
  await expect(tab(page, "Diagrams")).toHaveAttribute("aria-current", "page");
  expect(await dispatches(page)).toBe(1);
  record(testInfo, "1", ["F9 with default bindings -> diagrams"]);
});

test("S6 the large-graph fixture stays a bare canvas without shell shortcuts", async ({ page }) => {
  await page.goto("/?fixture=large-graph&nodes=200");
  await expect(nodes(page).first()).toBeVisible();
  await expect(page.locator("main[data-shell-dispatches]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Preferences", exact: true })).toHaveCount(0);
  const state = page.getByLabel("Large graph state");
  const before = await state.textContent();
  await page.keyboard.press("F9");
  await expect(state).toHaveText(before ?? "");
});

test("S7 the Appearance preference switches the Studio theme and survives a reload", async ({
  page,
}) => {
  await openFresh(page);
  const root = page.locator("html");
  const nodeBackground = () =>
    page
      .locator("[data-slot='workflow-node']")
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect(root).not.toHaveClass(/\bdark\b/);
  const light = await nodeBackground();

  const panel = await openPreferences(page);
  const appearance = panel.getByRole("radiogroup", { name: "Appearance" });
  await expect(appearance.getByRole("radio", { name: "Light" })).toBeChecked();
  await appearance.getByRole("radio", { name: "Dark" }).click();
  await expect(root).toHaveClass(/\bdark\b/);
  await closePreferences(page);
  await expect.poll(nodeBackground).not.toBe(light);

  await page.reload();
  await waitForPlayground(page);
  await expect(root).toHaveClass(/\bdark\b/);

  await openPreferences(page);
  await page
    .getByRole("region", { name: "Playground preferences" })
    .getByRole("radiogroup", { name: "Appearance" })
    .getByRole("radio", { name: "Light" })
    .click();
  await expect(root).not.toHaveClass(/\bdark\b/);
});
