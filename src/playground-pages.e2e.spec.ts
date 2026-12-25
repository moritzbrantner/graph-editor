// oxlint-disable no-await-in-loop -- the controls are checked in order.
// The Pages playground as a visitor uses it: views and graphs have an address, edits outlive a look
// at another view, and a phone shows the canvas without scrolling.
import { expect, test } from "@playwright/test";

const surface = "[data-slot='workflow-builder-surface']";

test("the address opens a graph, a diagram and the comparison", async ({ page }) => {
  await page.goto("/?example=incident-response");
  await expect(page.getByLabel("Graph")).toHaveValue("incident-response");
  await expect(page).toHaveTitle(/^Incident response/);
  await page.getByLabel("Graph").selectOption("data-pipeline");
  await expect(page).toHaveURL(/\?example=data-pipeline$/);

  const views = page.getByRole("navigation", { name: "Examples" });
  await views.getByRole("link", { name: "Diagrams" }).click();
  await page
    .getByRole("navigation", { name: "Diagram types" })
    .getByRole("link", { name: "Process" })
    .click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Process map" })).toBeVisible();

  await views.getByRole("link", { name: "Comparison with React Flow" }).click();
  await expect(page.getByRole("region", { name: "React Flow", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "What differs" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Process map" })).toBeVisible();
});

test("an edited graph is still there after another view", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Lead created", exact: true }).click();
  await page.keyboard.press("Delete");
  const lead = page.getByRole("button", { name: "Lead created", exact: true });
  await expect(lead).toHaveCount(0);
  const views = page.getByRole("navigation", { name: "Examples" });
  await views.getByRole("link", { name: "Diagrams" }).click();
  await expect(page.getByRole("heading", { name: "Relationship map" })).toBeVisible();
  await views.getByRole("link", { name: "Workflow" }).click();
  await expect(page.locator(surface)).toBeVisible();
  await expect(lead).toHaveCount(0);
});

test("a phone shows the canvas and its zoom controls without scrolling", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Phone layout");
  await page.goto("/");
  await expect(page.locator(surface)).toBeVisible();
  const viewport = page.viewportSize()!;
  const canvas = (await page.locator(surface).boundingBox())!;
  expect(canvas.width).toBeGreaterThan(viewport.width * 0.85);
  expect(viewport.height - canvas.y).toBeGreaterThan(200);
  for (const name of ["Show palette", "Fit view", "Zoom in"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
});
