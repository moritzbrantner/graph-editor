import { expect, test, type Page } from "@playwright/test";

// #189: in the Pages playground, the open inspector follows Undo and Redo of the selected node
// without reselecting it, and an unapplied edit survives a change to another field.

const isMobileProject = (projectName: string) => projectName === "mobile-chrome";

/** Narrow workbenches present the inspector as a drawer that starts closed and stays mounted. */
async function showInspector(page: Page, projectName: string) {
  if (!isMobileProject(projectName)) {
    return;
  }
  await page.getByRole("button", { name: "Show inspector", exact: true }).click();
  await expect(page.getByRole("region", { name: "Inspector", exact: true })).toBeVisible();
}

async function hideInspector(page: Page, projectName: string) {
  if (!isMobileProject(projectName)) {
    return;
  }
  await page.getByRole("button", { name: "Hide Inspector", exact: true }).click();
  await expect(page.getByRole("region", { name: "Inspector", exact: true })).toBeHidden();
}

test("the inspector shows undone and redone values of the selected node", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Lead created", exact: true }).click();
  await showInspector(page, testInfo.project.name);

  const owner = page.locator("#inspector-owner");
  const label = page.locator("#inspector-label");
  const apply = page.getByRole("button", { name: "Apply" });
  await expect(owner).toHaveValue("Sales");

  await owner.fill("Lifecycle Ops");
  await label.fill("Lead captured");
  await apply.click({ force: true });
  await expect(page.getByRole("button", { name: "Lead captured", exact: true })).toBeVisible();
  await expect(apply).toBeDisabled();

  await hideInspector(page, testInfo.project.name);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Lead created", exact: true })).toBeVisible();
  await showInspector(page, testInfo.project.name);
  await expect(owner).toHaveValue("Sales");
  await expect(label).toHaveValue("Lead created");
  await expect(apply).toBeDisabled();

  await hideInspector(page, testInfo.project.name);
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(page.getByRole("button", { name: "Lead captured", exact: true })).toBeVisible();
  await showInspector(page, testInfo.project.name);
  await expect(owner).toHaveValue("Lifecycle Ops");
  await expect(label).toHaveValue("Lead captured");
  await expect(apply).toBeDisabled();
});

test("an unapplied edit survives an undo of another field", async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo.project.name), "Docked inspector runs on desktop");
  await page.goto("/");
  await page.getByRole("button", { name: "Lead created", exact: true }).click();

  const owner = page.locator("#inspector-owner");
  const label = page.locator("#inspector-label");
  await label.fill("Lead captured");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("button", { name: "Lead captured", exact: true })).toBeVisible();

  // Type an unapplied owner draft, then undo the label change with the toolbar.
  await owner.fill("Draft owner");
  await page.getByRole("button", { name: "Undo" }).click();

  await expect(label).toHaveValue("Lead created");
  await expect(owner).toHaveValue("Draft owner");
  await expect(page.getByRole("button", { name: "Apply" })).toBeEnabled();
});
