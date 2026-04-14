import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";

async function expectNoSeriousViolations(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(250);

  const results = await new AxeBuilder({ page }).analyze();
  const violations = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );

  expect(violations).toEqual([]);
}

async function setNetworkState(page: Page, isOnline: boolean) {
  await page.evaluate((online) => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      get: () => online,
    });
    window.dispatchEvent(new Event(online ? "online" : "offline"));
  }, isOnline);
}

test("manual entry saves an item into inventory", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1100 });
  await page.goto("/");
  await page.getByRole("button", { name: "Manual entry" }).first().click();
  await expect(page.getByRole("heading", { name: "Manual entry" })).toBeVisible();
  await page.getByLabel("Item name").fill("Desk Lamp");
  await page.getByLabel("Category").selectOption("electronics");
  await page.getByRole("button", { name: "Office" }).click();
  const addButton = page.getByRole("button", { name: "Add to inventory" });
  await addButton.focus();
  await addButton.press("Enter");
  await page.goto("/inventory");
  await expect(page.getByText("Desk Lamp")).toBeVisible();
});

test("settings and offline fallback stay visible when connectivity changes", async ({
  page,
}) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByText("Install the app")).toBeVisible();
  await setNetworkState(page, false);
  await expect(
    page.getByText("Offline - changes will sync automatically."),
  ).toBeVisible();
  await page.goto("/~offline");
  await expect(
    page.getByRole("heading", { name: "You are offline right now" }),
  ).toBeVisible();
});

test("scanner page has no serious accessibility violations", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Scan household items" }),
  ).toBeVisible();
  await expectNoSeriousViolations(page);
});

test("settings page has no serious accessibility violations", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expectNoSeriousViolations(page);
});

test("offline document fallback has no serious accessibility violations", async ({
  page,
}) => {
  await page.goto("/~offline");
  await expect(
    page.getByRole("heading", { name: "You are offline right now" }),
  ).toBeVisible();
  await expectNoSeriousViolations(page);
});
