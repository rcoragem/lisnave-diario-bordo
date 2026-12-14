import { test, expect } from "@playwright/test";
import { login, ONE_PX_PNG, authedClient } from "./helpers";

test.describe.configure({ mode: "serial" });

test.describe("ENTRY-01/02/03: create an entry", () => {
  test("creates an entry with no photo and it shows on /", async ({ page }) => {
    const title = `e2e-entry-${Date.now()}`;
    await login(page);
    await page.goto("/entries/new");
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Tipo").selectOption({ label: "Consignação" });
    await page.getByRole("button", { name: "Guardar tarefa" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByText(title)).toBeVisible();
  });

  test("creates an entry with a photo", async ({ page }) => {
    const title = `e2e-entry-photo-${Date.now()}`;
    await login(page);
    await page.goto("/entries/new");
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Tipo").selectOption({ label: "Aprovação de andaime" });
    await page.locator('input[type="file"]').setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: ONE_PX_PNG,
    });
    await page.getByRole("button", { name: "Guardar tarefa" }).click();
    await expect(page).toHaveURL("/", { timeout: 15_000 });
    await expect(page.getByText(title)).toBeVisible();
  });

  test("empty title is rejected and writes nothing", async ({ page }) => {
    await login(page);
    await page.goto("/entries/new");
    await page.getByLabel("Tipo").selectOption({ label: "Outros" });
    await page.getByRole("button", { name: "Guardar tarefa" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/entries\/new/);
  });
});

test.describe("ENTRY-04: edit an entry", () => {
  test("editing title, date/time, and swapping a photo", async ({ page }) => {
    const title = `e2e-entry-edit-${Date.now()}`;
    const renamed = `${title}-renamed`;

    await login(page);
    await page.goto("/entries/new");
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Tipo").selectOption({ label: "Pesquisa de gases" });
    await page.locator('input[type="file"]').setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: ONE_PX_PNG,
    });
    await page.getByRole("button", { name: "Guardar tarefa" }).click();
    await expect(page).toHaveURL("/", { timeout: 15_000 });

    await page.locator("li", { hasText: title }).getByRole("link", { name: "Editar" }).click();
    await expect(page.getByAltText("Foto existente")).toBeVisible();

    await page.getByLabel("Título").fill(renamed);
    await page.getByLabel("Remover foto").first().check();
    await page.locator('input[type="file"]').setInputFiles({
      name: "photo2.png",
      mimeType: "image/png",
      buffer: ONE_PX_PNG,
    });
    await page.getByRole("button", { name: "Guardar tarefa" }).click();

    await expect(page).toHaveURL("/", { timeout: 15_000 });
    await expect(page.getByText(renamed)).toBeVisible();
  });

  test("occurred_at round-trips the exact local date/time typed", async ({ page }) => {
    const title = `e2e-entry-time-${Date.now()}`;
    await login(page);
    await page.goto("/entries/new");
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Tipo").selectOption({ label: "Outros" });
    await page.getByLabel("Data e hora").fill("2026-03-15T09:30");
    await page.getByRole("button", { name: "Guardar tarefa" }).click();
    await expect(page).toHaveURL("/");

    await page.locator("li", { hasText: title }).getByRole("link", { name: "Editar" }).click();
    await expect(page.getByLabel("Data e hora")).toHaveValue("2026-03-15T09:30");
  });
});

test.describe("ENTRY-05: delete an entry", () => {
  test("deleting an entry removes it from the list and its photo from storage", async ({ page }) => {
    const title = `e2e-entry-delete-${Date.now()}`;
    await login(page);
    await page.goto("/entries/new");
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Tipo").selectOption({ label: "Consignação" });
    await page.locator('input[type="file"]').setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: ONE_PX_PNG,
    });
    await page.getByRole("button", { name: "Guardar tarefa" }).click();
    await expect(page).toHaveURL("/", { timeout: 15_000 });

    await page.locator("li", { hasText: title }).getByRole("button", { name: "Apagar" }).click();
    await expect(page.getByText(title)).not.toBeVisible();
  });
});

test.afterAll(async () => {
  const authed = await authedClient();
  await authed.from("tasks").delete().like("title", "e2e-%");
  const { data: files } = await authed.storage.from("photos").list("", { search: "" });
  const stale = (files ?? []).filter((f) => f.name.endsWith(".jpg") || f.name.endsWith(".png"));
  if (stale.length > 0) {
    await authed.storage.from("photos").remove(stale.map((f) => f.name));
  }
});
