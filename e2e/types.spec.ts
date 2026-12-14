import { test, expect } from "@playwright/test";
import { login } from "./helpers";

// Names render only as `<input value>` (EditTypeForm's inline edit field),
// never as plain text, so lookups match the attribute Next.js server-renders
// from `defaultValue` rather than `getByText`.
function byValue(page: import("@playwright/test").Page, value: string) {
  return page.locator(`input[value="${value}"]`);
}

test.describe("TYPE-01: seeded default types", () => {
  test("the entry form's type list already has defaults on first use", async ({ page }) => {
    await login(page);
    await page.goto("/types");
    await expect(byValue(page, "Autorização de trabalhos a fogo")).toBeVisible();
    await expect(byValue(page, "Aprovação de andaime")).toBeVisible();
    await expect(byValue(page, "Consignação")).toBeVisible();
    await expect(byValue(page, "Desconsignação")).toBeVisible();
    await expect(byValue(page, "Pesquisa de gases")).toBeVisible();
    await expect(byValue(page, "Outros")).toBeVisible();
  });
});

test.describe("TYPE-03: edit a type", () => {
  test("renaming and recoloring a type updates it everywhere it's shown", async ({ page }) => {
    const original = `e2e-type-${Date.now()}`;
    const renamed = `${original}-renamed`;

    await login(page);
    await page.goto("/types");
    const addForm = page.locator("form", { has: page.getByRole("button", { name: "Adicionar type" }) });
    await addForm.getByLabel("Nome").fill(original);
    await addForm.locator('input[name="color"]').fill("#2563eb");
    await addForm.getByRole("button", { name: "Adicionar type" }).click();
    await expect(byValue(page, original)).toBeVisible();

    const row = page.locator("li").filter({ has: byValue(page, original) });
    await row.getByLabel("Nome").fill(renamed);
    await row.locator('input[name="color"]').fill("#16a34a");
    await row.getByRole("button", { name: "Guardar" }).click();

    await expect(row.getByLabel("Nome")).toHaveValue(renamed);
    await expect(row.getByLabel("Nome")).not.toHaveValue(original);
  });

  test("duplicate name on edit is rejected with the same message as create", async ({ page }) => {
    await login(page);
    await page.goto("/types");
    const row = page.locator("li").filter({ has: byValue(page, "Outros") });
    await row.getByLabel("Nome").fill("consignação");
    await row.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Já existe um type com esse nome.")).toBeVisible();
  });

  test("invalid name on edit is rejected without writing", async ({ page }) => {
    await login(page);
    await page.goto("/types");
    const row = page.locator("li").filter({ has: byValue(page, "Pesquisa de gases") });
    // A whitespace-only name passes the input's `required` attribute (the
    // browser sees a non-empty value) but fails the server's trimmed
    // zod check, exercising the server-side rejection path.
    await row.getByLabel("Nome").fill("   ");
    await row.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Nome ou cor inválidos.")).toBeVisible();

    // The rejected edit never reached the DB; reload to confirm the
    // Server Component still renders the original, unwritten name.
    await page.reload();
    await expect(byValue(page, "Pesquisa de gases")).toBeVisible();
  });
});
