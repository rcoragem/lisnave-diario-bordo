import type { Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Read lazily (no throw at module-load time) so `playwright test --list`
// can still enumerate tests even before `.env.local` exists. The clear
// "missing env" error is thrown from `login()` instead, at test-run time.
export const E2E_EMAIL = process.env.E2E_EMAIL ?? "";
export const E2E_PASSWORD = process.env.E2E_PASSWORD ?? "";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function anonClient(): SupabaseClient {
  requireEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL);
  requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", SUPABASE_KEY);
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false },
  });
}

let authedClientPromise: Promise<SupabaseClient> | null = null;

export function authedClient(): Promise<SupabaseClient> {
  if (!authedClientPromise) {
    authedClientPromise = (async () => {
      const client = anonClient();
      const email = requireEnv("E2E_EMAIL", E2E_EMAIL);
      const password = requireEnv("E2E_PASSWORD", E2E_PASSWORD);
      const { error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return client;
    })();
  }
  return authedClientPromise;
}

// 1x1 transparent PNG.
export const ONE_PX_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

function requireEnv(name: string, value: string): string {
  if (!value) {
    throw new Error(
      `Missing required env var "${name}". Set it in .env.local before running e2e tests.`,
    );
  }
  return value;
}

export async function login(
  page: Page,
  opts?: {
    email?: string;
    password?: string;
    startUrl?: string;
    expectSuccess?: boolean;
  },
): Promise<void> {
  const email = opts?.email ?? requireEnv("E2E_EMAIL", E2E_EMAIL);
  const password = opts?.password ?? requireEnv("E2E_PASSWORD", E2E_PASSWORD);
  const startUrl = opts?.startUrl ?? "/login";
  const expectSuccess = opts?.expectSuccess ?? true;

  await page.goto(startUrl);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  // A successful login navigates off /login; callers that immediately do a
  // hard `page.goto()` need that navigation (and the session cookie it
  // carries) to have landed first, since `goto` doesn't auto-retry like an
  // assertion does. Callers testing a deliberately wrong credential (which
  // stays on /login) opt out with `expectSuccess: false`.
  if (expectSuccess) {
    await page.waitForURL((url) => url.pathname !== "/login");
  }
}
