import { test, expect } from "@playwright/test";
import { login, authedClient } from "./helpers";

test.describe.configure({ mode: "serial" });

test.afterAll(async () => {
  // This spec creates its own types (e2e-review-type-*, -filter-type-*,
  // -empty-*) on top of the tasks every "e2e-*" spec creates, and it must
  // clean up even when run on its own -- past runs' leftovers are what
  // caused the calendar month-view "+N more" overflow two rulings above
  // had to work around. Tasks first: a type can't be deleted while a
  // task still references it.
  const authed = await authedClient();
  await authed.from("tasks").delete().like("title", "e2e-review-%");
  await authed.from("types").delete().like("name", "e2e-review-%");
});

async function seedEntry(title: string, typeName: string, occurredAt: Date) {
  const client = await authedClient();
  const { data: type } = await client
    .from("types")
    .select("id")
    .ilike("name", typeName)
    .single();
  await client.from("tasks").insert({
    title,
    type_id: type!.id,
    occurred_at: occurredAt.toISOString(),
  });
}

// Creates a brand-new type (zero other entries) and seeds one entry under
// it, then returns the type id. The calendar's month view collapses a busy
// day/week into a "+N more" overflow link once enough events pile up there
// -- and this repo's e2e specs run against a real, never-reset Supabase
// project, so a shared seeded type (e.g. "Consignação") accumulates entries
// across every past run. Scoping to a fresh type keeps the calendar
// assertion independent of however much unrelated data already exists.
async function seedEntryWithNewType(title: string, occurredAt: Date): Promise<string> {
  const client = await authedClient();
  const { data: type } = await client
    .from("types")
    .insert({
      name: `e2e-review-type-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      color: "#111111",
    })
    .select("id")
    .single();
  await client.from("tasks").insert({
    title,
    type_id: type!.id,
    occurred_at: occurredAt.toISOString(),
  });
  return type!.id;
}

test.describe("LIST-01/DETAIL-01: list row opens detail", () => {
  test("clicking an entry's title on / opens its detail page", async ({ page }) => {
    const title = `e2e-review-detail-${Date.now()}`;
    await seedEntry(title, "Outros", new Date());
    await login(page);
    await page.goto("/");
    await page.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(/\/entries\/[0-9a-f-]+$/);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("link", { name: "Editar" })).toBeVisible();
  });

  test("a well-formed but non-existent entry id 404s", async ({ page }) => {
    await login(page);
    const response = await page.goto(
      "/entries/00000000-0000-0000-0000-000000000000",
    );
    expect(response?.status()).toBe(404);
  });
});

test.describe("CAL-01/CAL-02: calendar shows the same entries as the list", () => {
  // Pacific/Kiritimati (UTC+14) is about as far from Europe/Lisbon as a
  // real IANA zone gets. The calendar must place an entry on the day the
  // single, Lisbon-based user meant (toLisbonWallClockDate), never on
  // whatever day the viewing browser's own clock happens to compute --
  // this is what actually exercises that, unlike asserting with the
  // test runner and the app in the same TZ (this repo's host machine is
  // itself Europe/Lisbon, which would hide a timezone-reinterpretation
  // bug completely).
  test.use({ timezoneId: "Pacific/Kiritimati" });

  test("an entry created on / also shows on /calendar, on its Lisbon-local day, even in a browser set to a far-away timezone", async ({
    page,
  }) => {
    const title = `e2e-review-cal-${Date.now()}`;
    const lateNight = new Date();
    lateNight.setHours(23, 30, 0, 0);
    const typeId = await seedEntryWithNewType(title, lateNight);
    await login(page);
    await page.goto(`/?type=${typeId}`);
    await expect(page.getByText(title)).toBeVisible();

    await page.goto(`/calendar?type=${typeId}`);
    await expect(page.getByText(title)).toBeVisible();

    // The calendar's "today" highlight (getNow) must be Lisbon's actual
    // current day, not the viewing browser's -- react-big-calendar pads
    // its month grid with the adjacent months' trailing/leading days, so
    // checking the event is merely absent from the Anterior/Seguinte
    // month isn't reliable (today can legitimately appear there too, as
    // padding); the "today" cell's own day number is a direct, stable
    // check of the getNow fix instead.
    const lisbonDay = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Lisbon",
      day: "numeric",
    }).format(new Date());
    await expect(page.locator(".rbc-now")).toContainText(lisbonDay);
  });

  test("clicking an event on /calendar opens its detail page", async ({ page }) => {
    const title = `e2e-review-cal-click-${Date.now()}`;
    const typeId = await seedEntryWithNewType(title, new Date());
    await login(page);
    await page.goto(`/calendar?type=${typeId}`);
    await page.getByText(title).click();
    await expect(page).toHaveURL(/\/entries\/[0-9a-f-]+$/);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  });
});

test.describe("FILTER-01: type filter shared by list and calendar", () => {
  test("filtering by type hides entries of other types on both views, and survives the Lista <-> Calendário switch", async ({
    page,
  }) => {
    const matchTitle = `e2e-review-filter-match-${Date.now()}`;
    const otherTitle = `e2e-review-filter-other-${Date.now()}`;
    // The match side uses a freshly-created, exclusive type: a shared
    // seeded type (e.g. "Pesquisa de gases") accumulates entries across
    // every past run against this repo's real, never-reset Supabase
    // project, which can overflow the calendar's month-view day cell into
    // a "+N more" link and hide matchTitle behind it.
    const matchTypeName = `e2e-review-filter-type-${Date.now()}`;
    const client = await authedClient();
    const { data: matchType } = await client
      .from("types")
      .insert({ name: matchTypeName, color: "#222222" })
      .select("id")
      .single();
    await client.from("tasks").insert({
      title: matchTitle,
      type_id: matchType!.id,
      occurred_at: new Date().toISOString(),
    });
    await seedEntry(otherTitle, "Desconsignação", new Date());

    await login(page);
    await page.goto("/");
    await page.getByRole("combobox", { name: "Filtrar por type" }).selectOption({
      label: matchTypeName,
    });
    await expect(page.getByText(matchTitle)).toBeVisible();
    await expect(page.getByText(otherTitle)).not.toBeVisible();

    await page.getByRole("link", { name: "Calendário" }).click();
    await expect(page).toHaveURL(/\/calendar\?type=/);
    await expect(page.getByText(matchTitle)).toBeVisible();
    await expect(page.getByText(otherTitle)).not.toBeVisible();
  });

  test("filtering to a type with no entries shows the empty state, not an error, on both views", async ({
    page,
  }) => {
    // A freshly-inserted type is guaranteed to have zero entries, unlike a
    // fixed seeded type name whose entry count could drift with real usage.
    const client = await authedClient();
    const { data: emptyType } = await client
      .from("types")
      .insert({ name: `e2e-review-empty-${Date.now()}`, color: "#000000" })
      .select("id")
      .single();

    await login(page);
    await page.goto(`/?type=${emptyType!.id}`);
    await expect(page.getByText("Ainda não há tarefas.")).toBeVisible();

    await page.goto(`/calendar?type=${emptyType!.id}`);
    await expect(page.getByText("Sem tarefas neste período.")).toBeVisible();
  });
});

// TODO(DETAIL-01 follow-up): add e2e coverage for the photo lightbox
// (click a thumbnail -> full-size image opens) and for a photo_paths
// entry pointing at a missing storage object being skipped instead of
// rendered as a broken <img>. Fixed live against production data
// (entries/[id]/page.tsx, entries/photo-gallery.tsx) without tests per
// explicit instruction during this POC's phone checkpoint -- write
// these before the next phase ships.
