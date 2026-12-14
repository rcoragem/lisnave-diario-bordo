import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test.describe("TYPE-01: seeded default types", () => {
  test("the entry form's type list already has defaults on first use", async ({ page }) => {
    await login(page);
    await page.goto("/types");
    await expect(page.getByText("Manutenção")).toBeVisible();
    await expect(page.getByText("Inspeção")).toBeVisible();
    await expect(page.getByText("Reparação")).toBeVisible();
    await expect(page.getByText("Limpeza")).toBeVisible();
    await expect(page.getByText("Outro")).toBeVisible();
  });
});
