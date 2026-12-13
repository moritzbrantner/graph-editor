import { expect, test, type Page } from "@playwright/test";

// Exact numeric inspector fields (#156, UI-008) in the Pages playground, with real keyboard focus
// and pointer interaction: the "Score fit" node's Threshold (slider plus exact field, 0–100, step
// 5) keeps cleared, incomplete, invalid and out-of-range drafts out of the inspector values, and
// every Apply puts exactly the accepted value into the document history, never a spurious 0 or NaN.

const selectAll = process.platform === "darwin" ? "Meta+A" : "Control+A";

async function selectNode(page: Page, label: string) {
  await page.getByRole("button", { name: label, exact: true }).click();
  await expect(page.locator("#inspector-label")).toHaveValue(label);
}

/** The authoritative threshold: reselecting remounts the inspector from the current document. */
async function documentThreshold(page: Page) {
  await selectNode(page, "Lead created");
  await selectNode(page, "Score fit");
  await page.getByRole("button", { name: "Data", exact: true }).click();
  const data = JSON.parse(await page.locator("#inspector-data").inputValue()) as {
    threshold?: unknown;
  };
  return data.threshold;
}

test("keeps numeric drafts out of the document and commits exact values", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Desktop inspector coverage");
  await page.goto("/");
  await selectNode(page, "Score fit");

  const exact = page.getByRole("spinbutton", { name: "Threshold value", exact: true });
  const slider = page.getByRole("slider", { name: "Threshold handle" });
  const apply = page.getByRole("button", { name: "Apply" });
  await expect(exact).toHaveValue("80");
  await expect(exact).toHaveAttribute("aria-valuemin", "0");
  await expect(exact).toHaveAttribute("aria-valuemax", "100");
  await expect(slider).toHaveAttribute("aria-valuenow", "80");

  // Clearing keeps the accepted value; an incomplete sign stays a focused draft and Escape reverts.
  await exact.click();
  await page.keyboard.press(selectAll);
  await page.keyboard.press("Backspace");
  await expect(exact).toHaveValue("");
  await page.keyboard.type("-");
  await expect(exact).toHaveValue("-");
  await expect(exact).toBeFocused();
  await expect(slider).toHaveAttribute("aria-valuenow", "80");
  await page.keyboard.press("Escape");
  await expect(exact).toHaveValue("80");
  await expect(apply).toBeDisabled();

  // A cleared field left empty reverts on blur instead of committing 0.
  await page.keyboard.press(selectAll);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Tab");
  await expect(exact).toHaveValue("80");
  await expect(apply).toBeDisabled();

  // An exact fraction typed through an incomplete decimal is not quantized to the slider step.
  await exact.click();
  await page.keyboard.press(selectAll);
  await page.keyboard.type("42.");
  await expect(exact).toHaveValue("42.");
  await page.keyboard.type("25");
  await page.keyboard.press("Enter");
  await expect(exact).toHaveValue("42.25");
  await expect(slider).toHaveAttribute("aria-valuenow", "42.25");
  await apply.click();
  expect(await documentThreshold(page)).toBe(42.25);

  // An invalid draft reverts when focus leaves; nothing is pending.
  await exact.click();
  await page.keyboard.press(selectAll);
  await page.keyboard.type("abc");
  await expect(exact).toHaveValue("abc");
  await page.keyboard.press("Tab");
  await expect(exact).toHaveValue("42.25");
  await expect(apply).toBeDisabled();

  // An out-of-range draft is never committed while typing (the in-range prefix 15 is); Enter
  // commits the nearest bound.
  await exact.click();
  await page.keyboard.press(selectAll);
  await page.keyboard.type("150");
  await expect(exact).toHaveValue("150");
  await expect(slider).toHaveAttribute("aria-valuenow", "15");
  await page.keyboard.press("Enter");
  await expect(exact).toHaveValue("100");
  await expect(slider).toHaveAttribute("aria-valuenow", "100");
  await apply.click();
  expect(await documentThreshold(page)).toBe(100);

  // The coarse slider, moved with the pointer, reaches the exact field as the same value.
  const track = page.locator("#inspector-threshold-slider");
  const box = (await track.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2);
  const sliderValue = await slider.getAttribute("aria-valuenow");
  expect(Number(sliderValue) % 5).toBe(0);
  expect(Number(sliderValue)).toBeGreaterThan(0);
  expect(Number(sliderValue)).toBeLessThan(100);
  await expect(exact).toHaveValue(sliderValue!);
  await apply.click();
  expect(await documentThreshold(page)).toBe(Number(sliderValue));

  // History holds exactly the applied values: no intermediate 0, NaN or empty commit.
  const undo = page.getByRole("button", { name: "Undo" });
  await undo.click();
  expect(await documentThreshold(page)).toBe(100);
  await undo.click();
  expect(await documentThreshold(page)).toBe(42.25);
  await undo.click();
  expect(await documentThreshold(page)).toBe(80);
  await expect(undo).toBeDisabled();
});
