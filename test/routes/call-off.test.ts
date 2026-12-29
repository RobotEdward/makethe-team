import { SELF, env } from "cloudflare:test";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "../../src/db/client.js";
import { auditLog, fixtures, notificationLog, players } from "../../src/db/schema.js";
import { ALLOWED, ORIGIN, signIn } from "../support/sign-in.js";
import {
  insertFixture,
  insertGame,
  insertMembership,
  insertPlayer,
  insertResponse,
  resetDatabase,
} from "../support/factories.js";
import { kickoffIn } from "../support/clock.js";

const db = getDb(env.DB);

function get(path: string, cookie: string) {
  return SELF.fetch(`${ORIGIN}${path}`, { headers: { cookie }, redirect: "manual" });
}

function post(path: string, cookie: string, reason: string, origin = ORIGIN) {
  return SELF.fetch(`${ORIGIN}${path}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin, cookie },
    body: new URLSearchParams({ reason }),
    redirect: "manual",
  });
}

/** A game the signed-in viewer is in, with one player per status that matters here. */
async function seed(
  opts: {
    role?: "owner" | "player";
    lifecycle?: "scheduled" | "open" | "played" | "cancelled";
    kicksOffAt?: Date;
  } = {},
) {
  const { cookie } = await signIn();
  const [viewer] = await db.select().from(players).where(eq(players.email, ALLOWED));
  const gameId = await insertGame(db, { name: "Thursday 7-a-side" });
  await insertMembership(db, gameId, viewer!.id, { role: opts.role ?? "owner" });
  const lifecycle = opts.lifecycle ?? "open";
  const fixtureId = await insertFixture(db, gameId, {
    lifecycle,
    kicksOffAt: opts.kicksOffAt ?? kickoffIn(24 * 7),
  });
  const ids: Record<string, string> = {};
  for (const status of ["in", "waitlisted", "out", "pending"] as const) {
    ids[status] = await insertPlayer(db, { name: `Player ${status}`, email: `${status}@example.com` });
    await insertMembership(db, gameId, ids[status]!);
    if (lifecycle !== "scheduled") await insertResponse(db, fixtureId, ids[status]!, { status });
  }
  return { cookie, viewerId: viewer!.id, gameId, fixtureId, ids, path: `/g/${gameId}/f/${fixtureId}/cancel` };
}

async function lifecycleOf(fixtureId: string) {
  const [row] = await db.select().from(fixtures).where(eq(fixtures.id, fixtureId));
  return row!.lifecycle;
}

async function cancellationLog() {
  return (await db.select().from(notificationLog)).filter((row) => row.notificationType === "n3");
}

beforeEach(async () => {
  await resetDatabase();
});

describe("calling a fixture off from its own page (M71)", () => {
  it("confirms on GET without writing anything", async () => {
    const { cookie, path, fixtureId } = await seed();

    const response = await get(path, cookie);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain(`action="${path}"`);
    expect(html).toContain("Call it off and email 2 people");
    expect(await lifecycleOf(fixtureId)).toBe("open");
    expect(await cancellationLog()).toHaveLength(0);
  });

  it("cancels, records who did it, and tells exactly the players in or waiting", async () => {
    const { cookie, path, fixtureId, gameId, viewerId, ids } = await seed();

    const response = await post(path, cookie, "Pitch flooded");
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("2 players have been emailed");
    expect(html).toContain(`href="/g/${gameId}/f/${fixtureId}"`);
    expect(await lifecycleOf(fixtureId)).toBe("cancelled");
    const told = new Set((await cancellationLog()).map((row) => row.playerId));
    expect(told).toEqual(new Set([ids["in"], ids["waitlisted"]]));
    const audit = (await db.select().from(auditLog)).filter((row) => row.action === "fixture.cancelled");
    expect(audit.map((row) => row.actorPlayerId)).toEqual([viewerId]);

    const page = await (await get(`/g/${gameId}/f/${fixtureId}`, cookie)).text();
    expect(page).toContain("This game is cancelled");
    expect(page).toContain('<p class="cancelled-reason">Pitch flooded</p>');
  });

  it("cancels a fixture that has not opened yet, telling nobody", async () => {
    const { cookie, path, fixtureId } = await seed({ lifecycle: "scheduled" });
    expect((await post(path, cookie, "")).status).toBe(200);
    expect(await lifecycleOf(fixtureId)).toBe("cancelled");
    expect(await cancellationLog()).toHaveLength(0);
  });

  it("leaves the game's other fixtures alone", async () => {
    const { cookie, path, gameId } = await seed();
    const nextWeek = await insertFixture(db, gameId, { lifecycle: "scheduled", kicksOffAt: kickoffIn(24 * 14) });
    await post(path, cookie, "");
    expect(await lifecycleOf(nextWeek)).toBe("scheduled");
  });

  it("sends a second press back to the fixture without emailing anyone again", async () => {
    const { cookie, path, gameId, fixtureId } = await seed();
    await post(path, cookie, "");
    const before = (await cancellationLog()).length;

    for (const again of [await post(path, cookie, ""), await get(path, cookie)]) {
      expect(again.status).toBe(303);
      expect(again.headers.get("location")).toBe(`/g/${gameId}/f/${fixtureId}`);
    }
    expect(await cancellationLog()).toHaveLength(before);
  });

  it("refuses once the game has kicked off", async () => {
    const { cookie, path, fixtureId } = await seed({ kicksOffAt: kickoffIn(-1) });
    expect((await get(path, cookie)).status).toBe(303);
    const response = await post(path, cookie, "");
    expect(response.status).toBe(422);
    expect(await response.text()).toContain("already kicked off");
    expect(await lifecycleOf(fixtureId)).toBe("open");
  });

  it("re-renders an over-long reason, still posting to this route", async () => {
    const { cookie, path, fixtureId } = await seed();
    const response = await post(path, cookie, "x".repeat(2001));
    expect(response.status).toBe(400);
    expect(await response.text()).toContain(`action="${path}"`);
    expect(await lifecycleOf(fixtureId)).toBe("open");
  });

  it("is a 404 for a member who does not run the game, on both verbs", async () => {
    const { cookie, path, fixtureId, gameId } = await seed({ role: "player" });
    expect((await get(path, cookie)).status).toBe(404);
    expect((await post(path, cookie, "")).status).toBe(404);
    expect(await lifecycleOf(fixtureId)).toBe("open");
    expect(await (await get(`/g/${gameId}/f/${fixtureId}`, cookie)).text()).not.toContain(path);
  });

  it("is a 404 for another game's fixture reached through your own game", async () => {
    const { cookie, gameId } = await seed();
    const otherGame = await insertGame(db);
    const theirs = await insertFixture(db, otherGame, { lifecycle: "open", kicksOffAt: kickoffIn(48) });
    expect((await post(`/g/${gameId}/f/${theirs}/cancel`, cookie, "")).status).toBe(404);
    expect(await lifecycleOf(theirs)).toBe("open");
  });

  it("refuses a post from another origin", async () => {
    const { cookie, path, fixtureId } = await seed();
    expect((await post(path, cookie, "", "https://evil.example")).status).toBe(403);
    expect(await lifecycleOf(fixtureId)).toBe("open");
  });

  it("marks the fixture cancelled in both Coming up lists", async () => {
    const { cookie, path, gameId } = await seed();
    await post(path, cookie, "");
    const badge = '<span class="status-badge status-cancelled">Cancelled</span>';
    expect(await (await get(`/g/${gameId}`, cookie)).text()).toContain(badge);
    expect(await (await get(`/g/${gameId}?as=player`, cookie)).text()).toContain(badge);
  });
});
