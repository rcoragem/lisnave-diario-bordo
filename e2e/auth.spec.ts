import { test, expect } from "@playwright/test";
import { login, E2E_EMAIL, E2E_PASSWORD } from "./helpers";

const WRONG_PASSWORD_MESSAGE = "Email ou password incorretos.";
const WRONG_PASSWORD_HINT = "Verifique as suas credenciais e tente novamente.";

test.describe("AUTH-01: login happy path", () => {
  test("logs in with correct credentials and lands on /", async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL("/");
    await expect(
      page.getByText(`Sessão iniciada como ${E2E_EMAIL}`),
    ).toBeVisible();
  });
});

test.describe("D-05: generic login failure message", () => {
  test("wrong password shows the generic error", async ({ page }) => {
    await login(page, { password: "definitely-wrong-password", expectSuccess: false });
    await expect(page).toHaveURL(/\/login/);
    // Next.js always renders a hidden role="alert" route-announcer, so scope
    // to the alert that actually carries the error copy.
    const errorAlert = page.getByRole("alert").filter({ hasText: WRONG_PASSWORD_MESSAGE });
    await expect(errorAlert).toContainText(WRONG_PASSWORD_MESSAGE);
    await expect(errorAlert).toContainText(WRONG_PASSWORD_HINT);
  });

  test("unknown email shows the identical generic error", async ({ page }) => {
    const unknownEmail = `nao-existe-${Date.now()}@example.com`;
    await login(page, { email: unknownEmail, password: "any-password", expectSuccess: false });
    await expect(page).toHaveURL(/\/login/);
    const errorAlert = page.getByRole("alert").filter({ hasText: WRONG_PASSWORD_MESSAGE });
    await expect(errorAlert).toContainText(WRONG_PASSWORD_MESSAGE);
    await expect(errorAlert).toContainText(WRONG_PASSWORD_HINT);
  });
});

test.describe("AUTH-02: session persists across reload and new pages", () => {
  test("stays logged in after reload", async ({ page }) => {
    await login(page);
    await expect(page).toHaveURL("/");
    await page.reload();
    await expect(page).not.toHaveURL(/\/login/);
    await expect(
      page.getByText(`Sessão iniciada como ${E2E_EMAIL}`),
    ).toBeVisible();
  });

  test("a new page in the same context is also logged in", async ({
    page,
    context,
  }) => {
    await login(page);
    await expect(page).toHaveURL("/");

    const secondPage = await context.newPage();
    await secondPage.goto("/");
    await expect(secondPage).not.toHaveURL(/\/login/);
    await expect(
      secondPage.getByText(`Sessão iniciada como ${E2E_EMAIL}`),
    ).toBeVisible();
  });
});

test.describe("AUTH-03: logout", () => {
  test("logs out and subsequent access redirects to /login", async ({
    page,
  }) => {
    await login(page);
    await expect(page).toHaveURL("/");

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL("/login");

    await page.goto("/");
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});

test.describe("D-04: return-to redirect", () => {
  test("unauthenticated visit preserves the original destination", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto("/?from=e2e");
    await expect(page).toHaveURL("/login?next=%2F%3Ffrom%3De2e");

    await page.getByLabel("Email").fill(E2E_EMAIL);
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("/?from=e2e");

    const url = new URL(page.url());
    expect(url.pathname + url.search).toBe("/?from=e2e");

    await context.close();
  });

  test("open-redirect guard: a protocol-relative next is not followed", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto("/login?next=//example.com");
    await page.getByLabel("Email").fill(E2E_EMAIL);
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("/");

    const url = new URL(page.url());
    expect(url.origin).toBe(new URL(page.url()).origin);
    expect(url.pathname).toBe("/");

    await context.close();
  });
});

test.describe("AUTH-04: server-side rejection without a session", () => {
  test("a cookie-less request to / is redirected to /login", async ({
    playwright,
    baseURL,
  }) => {
    const apiContext = await playwright.request.newContext({ baseURL });

    const response = await apiContext.get("/", { maxRedirects: 0 });
    expect([303, 307]).toContain(response.status());
    expect(response.headers()["location"]).toContain("/login");
    const body = await response.text();
    expect(body).not.toContain("Sessão iniciada");

    await apiContext.dispose();
  });

  test("the CVE-2025-29927 x-middleware-subrequest header does not bypass the gate", async ({
    playwright,
    baseURL,
  }) => {
    const apiContext = await playwright.request.newContext({ baseURL });

    const response = await apiContext.get("/", {
      maxRedirects: 0,
      headers: {
        "x-middleware-subrequest":
          "src/proxy:src/proxy:src/proxy:src/proxy:src/proxy",
      },
    });
    expect([303, 307]).toContain(response.status());
    expect(response.headers()["location"]).toContain("/login");
    const body = await response.text();
    expect(body).not.toContain("Sessão iniciada");

    await apiContext.dispose();
  });
});
