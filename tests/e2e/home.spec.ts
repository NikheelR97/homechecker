import { test, expect } from "@playwright/test";

test("loads the app shell", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Home Inventory" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Scanner" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByText("Sprint 1 Design System")).toBeVisible();
});
