// oxlint-disable no-await-in-loop -- gestures are dispatched in order.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type CDPSession, type Page, type TestInfo } from "@playwright/test";

// Canvas notes (#218) on the real workbench example: create, edit, move, resize, attach, delete
// and undo with the mouse and keyboard on desktop and with touch on mobile.

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

const notes = (page: Page) => page.locator("[data-slot='workflow-builder-annotation']");
const noteById = (page: Page, id: string) =>
  page.locator(`[data-slot='workflow-builder-annotation'][data-annotation-id='${id}']`);
const body = (page: Page, id: string) =>
  noteById(page, id).locator("[data-slot='workflow-builder-annotation-body']");
const editor = (page: Page) => page.locator("[data-slot='workflow-builder-annotation-editor']");
const surface = (page: Page) => page.locator("[data-slot='workflow-builder-surface']");
const nodeHeader = (page: Page, id: string) =>
  page.locator(
    `[data-slot='workflow-builder-node'][data-node-id='${id}'] [data-slot='workflow-node-header']`,
  );

type NoteState = { id: string; x: number; y: number; width: number; height: number };

async function noteState(page: Page, id: string): Promise<NoteState> {
  return noteById(page, id).evaluate((element) => {
    const data = (element as HTMLElement).dataset;
    return {
      id: data.annotationId!,
      x: Number(data.x),
      y: Number(data.y),
      width: Number(data.width),
      height: Number(data.height),
    };
  });
}

async function noteIds(page: Page) {
  return notes(page).evaluateAll((elements) =>
    elements.map((element) => (element as HTMLElement).dataset.annotationId!).sort(),
  );
}

async function zoom(page: Page) {
  return page
    .locator("[data-slot='workflow-builder-viewport']")
    .evaluate((viewport) => new DOMMatrix(getComputedStyle(viewport).transform).a);
}

async function center(page: Page, selector: ReturnType<Page["locator"]>) {
  const box = (await selector.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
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

async function open(page: Page) {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.goto("/?example=canvas-notes");
  await expect(notes(page)).toHaveCount(3);
}

test("creates, edits, moves, resizes and undoes a note with the mouse and keyboard", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Mouse and keyboard run on desktop");
  await open(page);
  const before = await noteIds(page);

  // Create from the toolbar: the editor opens and owns the keys.
  await page.getByRole("button", { name: "Add note" }).first().click();
  await expect(notes(page)).toHaveCount(4);
  await expect(editor(page)).toBeFocused();
  const createdId = (await noteIds(page)).find((id) => !before.includes(id));
  // Typing never reaches canvas shortcuts: Delete, arrows and Shift+N stay in the text.
  await page.keyboard.type("Retry policy");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Backoff is exponential, Nightly.");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Delete");
  await page.keyboard.press("Control+Enter");
  await expect(editor(page)).toHaveCount(0);
  await expect(body(page, createdId!)).toBeFocused();
  await expect(body(page, createdId!)).toHaveAccessibleName(/^Retry policy/);
  await expect(noteById(page, createdId!)).toContainText("Backoff is exponential, Nightly");
  await expect(notes(page)).toHaveCount(4);
  await attach(page, testInfo, "created");

  // Each completed edit is one undo step: the text, then the note.
  await page.keyboard.press("Control+z");
  await expect(noteById(page, createdId!)).toContainText("Empty note");
  await page.keyboard.press("Control+z");
  await expect(notes(page)).toHaveCount(3);
  await page.keyboard.press("Control+Shift+z");
  await page.keyboard.press("Control+Shift+z");
  await expect(noteById(page, createdId!)).toContainText("Retry policy");

  // Move by dragging: one step, whatever the number of pointer moves.
  const zoomLevel = await zoom(page);
  const start = await noteState(page, createdId!);
  const from = await center(page, body(page, createdId!));
  await mouseDrag(page, from, { x: from.x + 80, y: from.y + 40 });
  const moved = await noteState(page, createdId!);
  expect(Math.abs(moved.x - (start.x + 80 / zoomLevel))).toBeLessThanOrEqual(1);
  expect(Math.abs(moved.y - (start.y + 40 / zoomLevel))).toBeLessThanOrEqual(1);
  // The drag never panned the canvas or started a marquee.
  await expect(page.locator("[data-slot='workflow-builder-marquee']")).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect.poll(() => noteState(page, createdId!)).toEqual(start);
  await page.keyboard.press("Control+Shift+z");

  // Resize from the corner handle.
  await body(page, createdId!).hover();
  const handle = await center(
    page,
    noteById(page, createdId!).locator("[data-slot='workflow-builder-annotation-resize']"),
  );
  await mouseDrag(page, handle, { x: handle.x + 60, y: handle.y + 30 });
  const resized = await noteState(page, createdId!);
  expect(Math.abs(resized.width - (moved.width + 60 / zoomLevel))).toBeLessThanOrEqual(1);
  expect(Math.abs(resized.height - (moved.height + 30 / zoomLevel))).toBeLessThanOrEqual(1);
  expect(resized.x).toBe(moved.x);

  // Keyboard: arrows move by 10, Alt by 1, Shift resizes; Enter edits and Escape discards.
  await body(page, createdId!).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Alt+ArrowDown");
  await page.keyboard.press("Shift+ArrowRight");
  await expect
    .poll(() => noteState(page, createdId!))
    .toEqual({ ...resized, x: resized.x + 10, y: resized.y + 1, width: resized.width + 10 });
  await page.keyboard.press("Enter");
  await expect(editor(page)).toBeFocused();
  await page.keyboard.type(" (draft)");
  await page.keyboard.press("Escape");
  await expect(body(page, createdId!)).toBeFocused();
  await expect(noteById(page, createdId!)).not.toContainText("(draft)");

  // Delete removes only the note, and undo restores it.
  const nodeCount = await page.locator("[data-slot='workflow-builder-node']").count();
  await page.keyboard.press("Delete");
  await expect(notes(page)).toHaveCount(3);
  await expect(page.locator("[data-slot='workflow-builder-node']")).toHaveCount(nodeCount);
  await expect(surface(page)).toBeFocused();
  await page.keyboard.press("Control+z");
  await expect(notes(page)).toHaveCount(4);
});

test("attaches a note to a node it then follows, and keeps it when the node is deleted", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Mouse and keyboard run on desktop");
  await open(page);

  // Attach from the note's own menu, entirely by keyboard.
  await body(page, "note-overview").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const attachButton = noteById(page, "note-overview").locator(
    "[data-slot='workflow-builder-annotation-attach']",
  );
  await expect(attachButton).toBeFocused();
  await page.keyboard.press("Enter");
  const menu = page.locator("[data-slot='workflow-builder-annotation-attach-menu']");
  await expect(menu).toBeVisible();
  await menu
    .locator("[data-slot='workflow-builder-annotation-attach-target'][data-target='node:orders']")
    .click();
  await expect(noteById(page, "note-overview")).toHaveAttribute("data-attached-to", "node:orders");
  await expect(body(page, "note-overview")).toHaveAccessibleName(/^Order pipeline .* on Orders$/);

  // Dragging the node moves the note by the same offset; one undo restores both.
  const zoomLevel = await zoom(page);
  const start = await noteState(page, "note-overview");
  const header = await center(page, nodeHeader(page, "orders"));
  await mouseDrag(page, header, { x: header.x + 50, y: header.y + 100 });
  const followed = await noteState(page, "note-overview");
  expect(Math.abs(followed.x - (start.x + 50 / zoomLevel))).toBeLessThanOrEqual(1);
  expect(Math.abs(followed.y - (start.y + 100 / zoomLevel))).toBeLessThanOrEqual(1);
  await attach(page, testInfo, "followed");
  await surface(page).focus();
  await page.keyboard.press("Control+z");
  await expect.poll(() => noteState(page, "note-overview")).toEqual(start);

  // A group's note follows the whole group (Shift+arrows on the selected group).
  const groupNoteStart = await noteState(page, "note-processing");
  const groupFrame = page.locator(
    "[data-slot='workflow-builder-group'][data-group-id='processing']",
  );
  await groupFrame.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+ArrowRight");
  await expect
    .poll(() => noteState(page, "note-processing"))
    .toEqual({ ...groupNoteStart, x: groupNoteStart.x + 10 });
  await page.keyboard.press("Control+z");
  await expect.poll(() => noteState(page, "note-processing")).toEqual(groupNoteStart);

  // Deleting the target keeps the note where it is, detached.
  const warehouseNote = await noteState(page, "note-warehouse");
  await nodeHeader(page, "warehouse").click();
  await page.keyboard.press("Delete");
  await expect(
    page.locator("[data-slot='workflow-builder-node'][data-node-id='warehouse']"),
  ).toHaveCount(0);
  await expect(noteById(page, "note-warehouse")).not.toHaveAttribute("data-attached-to", /.+/);
  expect(await noteState(page, "note-warehouse")).toEqual(warehouseNote);
  await page.keyboard.press("Control+z");
  await expect(noteById(page, "note-warehouse")).toHaveAttribute(
    "data-attached-to",
    "node:warehouse",
  );

  // Detach from the menu.
  await body(page, "note-overview").click();
  await attachButton.click();
  await page.locator("[data-slot='workflow-builder-annotation-detach']").click();
  await expect(noteById(page, "note-overview")).not.toHaveAttribute("data-attached-to", /.+/);
});

test("find reaches a note by its text, overview shows icons, and notes pass axe", async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Mouse and keyboard run on desktop");
  await open(page);
  await surface(page).focus();
  await page.keyboard.press("Control+f");
  await page.keyboard.type("02:00");
  const result = page.locator("[data-slot='workflow-builder-node-finder-result']");
  await expect(result).toHaveCount(1);
  await expect(result).toHaveAttribute("data-result-kind", "annotation");
  await page.keyboard.press("Enter");
  await expect(body(page, "note-overview")).toBeFocused();

  // Accessibility with a focused note, then with its editor open.
  const axe = async () => {
    const results = await new AxeBuilder({ page })
      .include("[data-slot='workflow-builder']")
      .analyze();
    expect(
      results.violations.filter(
        (violation) => violation.impact === "serious" || violation.impact === "critical",
      ),
    ).toEqual([]);
  };
  await axe();
  await page.keyboard.press("Enter");
  await expect(editor(page)).toBeFocused();
  await axe();
  await page.keyboard.press("Escape");

  // Overview: notes shrink to icons and stay focusable.
  for (let step = 0; step < 5; step += 1) {
    const zoomOut = page.getByRole("button", { name: "Zoom out" }).first();
    if (await zoomOut.isDisabled()) break;
    await zoomOut.click();
  }
  await expect(surface(page)).toHaveAttribute("data-detail-level", "overview");
  for (const id of ["note-overview", "note-warehouse", "note-processing"]) {
    await expect(noteById(page, id)).toHaveAttribute("data-detail", "icon");
  }
  await attach(page, testInfo, "overview");
});

test("touch: adds, edits, moves, attaches and deletes a note", async ({
  page,
  context,
}, testInfo) => {
  test.skip(!isMobileProject(testInfo.project.name), "Requires a touchscreen context");
  await open(page);
  const touch = await context.newCDPSession(page);
  const transform = () =>
    page
      .locator("[data-slot='workflow-builder-viewport']")
      .evaluate((viewport) => getComputedStyle(viewport).transform);
  const before = await noteIds(page);

  await page.getByRole("button", { name: "Add note" }).first().tap();
  await expect(editor(page)).toBeFocused();
  const createdId = (await noteIds(page)).find((id) => !before.includes(id));
  await page.keyboard.type("Tapped note");
  // Tapping the empty canvas leaves the editor and saves the text.
  const surfaceBox = (await surface(page).boundingBox())!;
  await page.touchscreen.tap(surfaceBox.x + 20, surfaceBox.y + surfaceBox.height - 60);
  await expect(editor(page)).toHaveCount(0);
  await expect(noteById(page, createdId!)).toContainText("Tapped note");

  // A one-finger drag on the note moves it; the canvas does not pan.
  const transformBefore = await transform();
  const start = await noteState(page, createdId!);
  const from = await center(page, body(page, createdId!));
  await touchDrag(touch, from, { x: from.x + 60, y: from.y + 30 });
  const zoomLevel = await zoom(page);
  const moved = await noteState(page, createdId!);
  expect(Math.abs(moved.x - (start.x + 60 / zoomLevel))).toBeLessThanOrEqual(1);
  expect(Math.abs(moved.y - (start.y + 30 / zoomLevel))).toBeLessThanOrEqual(1);
  expect(await transform()).toBe(transformBefore);

  // A tap shows the note's controls; attach to a node from its menu.
  await body(page, createdId!).tap();
  const attachButton = noteById(page, createdId!).locator(
    "[data-slot='workflow-builder-annotation-attach']",
  );
  await expect(attachButton).toHaveCSS("opacity", "1");
  await attachButton.tap();
  const target = page.locator("[data-slot='workflow-builder-annotation-attach-target']").first();
  const targetId = (await target.getAttribute("data-target"))!;
  await target.tap();
  await expect(noteById(page, createdId!)).toHaveAttribute("data-attached-to", targetId);
  await attach(page, testInfo, "touch: attached");

  // Edit from the pencil control.
  await body(page, createdId!).tap();
  await noteById(page, createdId!).locator("[data-slot='workflow-builder-annotation-edit']").tap();
  await expect(editor(page)).toBeFocused();
  await page.keyboard.type("!");
  await page.touchscreen.tap(surfaceBox.x + 20, surfaceBox.y + surfaceBox.height - 60);
  await expect(noteById(page, createdId!)).toContainText("Tapped note!");

  // Delete, then undo from the toolbar.
  await body(page, createdId!).tap();
  await noteById(page, createdId!)
    .locator("[data-slot='workflow-builder-annotation-remove']")
    .tap();
  await expect(noteById(page, createdId!)).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).first().tap();
  await expect(noteById(page, createdId!)).toHaveCount(1);
  await expect(noteById(page, createdId!)).toHaveAttribute("data-attached-to", targetId);
});
