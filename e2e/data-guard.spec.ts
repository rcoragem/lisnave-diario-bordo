import { test, expect } from "@playwright/test";
import { login, anonClient, authedClient, ONE_PX_PNG } from "./helpers";

test.describe.configure({ mode: "serial" });

test.describe("AUTH-04: RLS, storage and sign-up guards", () => {
  test("AUTH-04 RLS anon types", async () => {
    const anon = anonClient();
    const { data, error: selectError } = await anon.from("types").select("*");
    if (!selectError) {
      expect(data).toEqual([]);
    }

    const { error: insertError } = await anon
      .from("types")
      .insert({ name: `e2e-anon-${Date.now()}`, color: "#123456" });
    expect(insertError).not.toBeNull();
  });

  test("AUTH-04 RLS anon tasks", async () => {
    const anon = anonClient();
    const { data, error: selectError } = await anon.from("tasks").select("*");
    if (!selectError) {
      expect(data).toEqual([]);
    }

    const { error: insertError } = await anon.from("tasks").insert({
      title: `e2e-anon-${Date.now()}`,
      type_id: "00000000-0000-0000-0000-000000000000",
    });
    expect(insertError).not.toBeNull();
  });

  test("AUTH-04 storage anon", async () => {
    const anon = anonClient();
    const { error } = await anon.storage
      .from("photos")
      .upload(`e2e-anon-${Date.now()}.png`, ONE_PX_PNG, {
        contentType: "image/png",
      });
    expect(error).not.toBeNull();
  });

  test("AUTH-04 storage private", async () => {
    const authed = await authedClient();
    const path = `e2e-${Date.now()}.png`;

    const { error: uploadError } = await authed.storage
      .from("photos")
      .upload(path, ONE_PX_PNG, { contentType: "image/png" });
    expect(uploadError).toBeNull();

    const { error: downloadError } = await authed.storage
      .from("photos")
      .download(path);
    expect(downloadError).toBeNull();

    const { data: publicUrlData } = authed.storage
      .from("photos")
      .getPublicUrl(path);
    const response = await fetch(publicUrlData.publicUrl);
    expect(response.status).not.toBe(200);

    const { error: removeError } = await authed.storage
      .from("photos")
      .remove([path]);
    expect(removeError).toBeNull();
  });

  test("AUTH-04 RLS authenticated", async () => {
    const authed = await authedClient();
    const name = `e2e-db-${Date.now()}`;

    const { error: insertError } = await authed
      .from("types")
      .insert({ name, color: "#123456" });
    expect(insertError).toBeNull();

    const { data, error: selectError } = await authed
      .from("types")
      .select("*")
      .eq("name", name);
    expect(selectError).toBeNull();
    expect(data).toHaveLength(1);

    const { error: deleteError } = await authed
      .from("types")
      .delete()
      .eq("name", name);
    expect(deleteError).toBeNull();
  });

  test("T-01-04 sign-ups disabled", async () => {
    const anon = anonClient();
    const { error } = await anon.auth.signUp({
      email: `e2e-signup-${Date.now()}@example.com`,
      password: "e2e-password-not-used",
    });
    expect(
      error,
      "Disable sign-ups in Supabase dashboard and delete user e2e-signup-*",
    ).not.toBeNull();
  });
});

test.describe("AUTH-04: types UI data slice", () => {
  test("AUTH-04 data slice", async ({ page }) => {
    const name = `e2e-ui-${Date.now()}`;

    await login(page);
    await page.goto("/types");
    const addForm = page.locator("form", { has: page.getByRole("button", { name: "Adicionar type" }) });
    await addForm.getByLabel("Nome").fill(name);
    await addForm.locator('input[name="color"]').fill("#2563eb");
    await addForm.getByRole("button", { name: "Adicionar type" }).click();

    // The name renders only as an EditTypeForm input value, not plain text.
    await expect(page.locator(`input[value="${name}"]`)).toBeVisible();

    await page.reload();
    await expect(page.locator(`input[value="${name}"]`)).toBeVisible();
  });

  test("AUTH-04 action replay", async ({ page, playwright, baseURL }) => {
    const name = `e2e-replay-${Date.now()}`;

    await login(page);
    await page.goto("/types");
    const addForm = page.locator("form", { has: page.getByRole("button", { name: "Adicionar type" }) });

    let captured:
      | { url: string; headers: Record<string, string>; postData: string | null }
      | null = null;

    await page.route("**/*", async (route) => {
      const request = route.request();
      const headers = await request.allHeaders();
      if (!captured && headers["next-action"]) {
        captured = {
          url: request.url(),
          headers: {
            "next-action": headers["next-action"],
            "next-router-state-tree": headers["next-router-state-tree"],
            "content-type": headers["content-type"],
          },
          postData: request.postData(),
        };
        await route.abort();
        return;
      }
      await route.continue();
    });

    await addForm.getByLabel("Nome").fill(name);
    await addForm.locator('input[name="color"]').fill("#2563eb");
    await addForm.getByRole("button", { name: "Adicionar type" }).click();
    await expect.poll(() => captured).not.toBeNull();

    const payload = captured as unknown as {
      url: string;
      headers: Record<string, string>;
      postData: string | null;
    };

    const apiContext = await playwright.request.newContext({ baseURL });

    await apiContext.post(payload.url, {
      headers: payload.headers,
      data: payload.postData ?? undefined,
    });

    await apiContext.post(payload.url, {
      headers: {
        ...payload.headers,
        "x-middleware-subrequest":
          "src/proxy:src/proxy:src/proxy:src/proxy:src/proxy",
      },
      data: payload.postData ?? undefined,
    });

    await apiContext.dispose();

    const authed = await authedClient();
    const { count } = await authed
      .from("types")
      .select("*", { count: "exact", head: true })
      .eq("name", name);
    expect(count).toBe(0);
  });
});

test.afterAll(async () => {
  const authed = await authedClient();
  await authed.from("types").delete().like("name", "e2e-%");
  const { data: files } = await authed.storage.from("photos").list("", {
    search: "e2e-",
  });
  if (files && files.length > 0) {
    await authed.storage.from("photos").remove(files.map((f) => f.name));
  }
});
