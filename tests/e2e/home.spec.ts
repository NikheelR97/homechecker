import { test, expect } from "@playwright/test";

test("loads the app shell", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Scan household items" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Scanner" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("button", { name: "Manual entry" }).first()).toBeVisible();
});
