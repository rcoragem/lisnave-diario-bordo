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

test.describe("TYPE-03: edit a type", () => {
  test("renaming and recoloring a type updates it everywhere it's shown", async ({ page }) => {
    const original = `e2e-type-${Date.now()}`;
    const renamed = `${original}-renamed`;

    await login(page);
    await page.goto("/types");
    await page.getByLabel("Nome").fill(original);
    await page.locator('input[name="color"]').first().fill("#2563eb");
    await page.getByRole("button", { name: "Adicionar type" }).click();
    await expect(page.getByText(original)).toBeVisible();

    const row = page.locator("li", { hasText: original });
    await row.getByLabel("Nome").fill(renamed);
    await row.locator('input[name="color"]').fill("#16a34a");
    await row.getByRole("button", { name: "Guardar" }).click();

    await expect(page.getByText(renamed)).toBeVisible();
    await expect(page.getByText(original, { exact: true })).not.toBeVisible();
  });

  test("duplicate name on edit is rejected with the same message as create", async ({ page }) => {
    await login(page);
    await page.goto("/types");
    const row = page.locator("li", { hasText: "Outro" });
    await row.getByLabel("Nome").fill("manutenção");
    await row.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Já existe um type com esse nome.")).toBeVisible();
  });

  test("invalid name on edit is rejected without writing", async ({ page }) => {
    await login(page);
    await page.goto("/types");
    const row = page.locator("li", { hasText: "Limpeza" });
    await row.getByLabel("Nome").fill("");
    await row.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Nome ou cor inválidos.")).toBeVisible();
    await expect(page.getByText("Limpeza")).toBeVisible();
  });
});
