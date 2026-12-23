import { SELF } from "cloudflare:test";
import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import {
  fixturePath,
  fixturePaymentsPath,
  gamePath,
  paymentsPath,
  paymentsPricePath,
  paymentsSetupPath,
  playerPaymentActionPath,
  playerPaymentsPath,
  type PlayerPaymentAction,
} from "../../src/auth/paths.js";
import { listBalances } from "../../src/db/payment-queries.js";
import { auditLog, fixtures, games, memberships, paymentEntries, players, responses } from "../../src/db/schema.js";
import { erasePlayer } from "../../src/domain/erase-player.js";
import { materialiseGame } from "../../src/domain/materialise.js";
import { updateGame } from "../../src/domain/update-game.js";
import { setUpPayments } from "../../src/domain/payments/record.js";
import { insertFixture, insertGame, insertMembership, insertPlayer, insertResponse, resetDatabase, testDb } from "../support/factories.js";
import { kickoffIn, NOW } from "../support/clock.js";
import { ALLOWED, ORIGIN, signIn } from "../support/sign-in.js";

const db = testDb();
const DAY = 24;
const FROM = kickoffIn(-30 * DAY);

interface Scene { cookie: string; ownerId: string; gameId: string; adaId: string }

/** A signed-in organiser, a tracked game at £5, and one squad member, Ada. */
async function scene(overrides: Parameters<typeof insertGame>[1] = {}): Promise<Scene> {
  const { cookie } = await signIn();
  const [owner] = await db.select().from(players).where(eq(players.email, ALLOWED));
  const gameId = await insertGame(db, { matchPricePence: 500, paymentsFrom: FROM, ...overrides });
  await insertMembership(db, gameId, owner!.id, { role: "owner" });
  const adaId = await insertPlayer(db, { name: "Ada Okafor" });
  await insertMembership(db, gameId, adaId);
  return { cookie, ownerId: owner!.id, gameId, adaId };
}

async function match(gameId: string, hours: number, inIds: string[], overrides: Partial<typeof fixtures.$inferInsert> = {}) {
  const id = await insertFixture(db, gameId, { kicksOffAt: kickoffIn(hours), lifecycle: "played", matchPricePence: 500, ...overrides });
  for (const playerId of inIds) await insertResponse(db, id, playerId, { status: "in" });
  return id;
}

const get = (path: string, cookie: string) => SELF.fetch(`${ORIGIN}${path}`, { headers: { cookie }, redirect: "manual" });
const post = (path: string, cookie: string, body: Record<string, string>, origin = ORIGIN) =>
  SELF.fetch(`${ORIGIN}${path}`, {
    method: "POST",
    headers: { cookie, origin, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    redirect: "manual",
  });

async function balance(gameId: string, playerId: string): Promise<number | undefined> {
  const [game] = await db.select().from(games).where(eq(games.id, gameId));
  return (await listBalances(db, game!, new Date(Date.now()))).find((row) => row.playerId === playerId)?.balancePence;
}

beforeEach(resetDatabase);

describe("what a player is charged for", () => {
  it("is every match they were in since the start date that has kicked off and wasn't called off", async () => {
    const { gameId, adaId } = await scene();
    await match(gameId, -7 * DAY, [adaId]);
    await match(gameId, -1, [adaId], { lifecycle: "open" });
    expect(await balance(gameId, adaId)).toBe(-1000);

    await match(gameId, 5, [adaId], { lifecycle: "open" });
    await match(gameId, -31 * DAY, [adaId]);
    await match(gameId, -3 * DAY, [adaId], { lifecycle: "cancelled" });
    const missed = await match(gameId, -4 * DAY, []);
    await insertResponse(db, missed, adaId, { status: "waitlisted" });
    expect(await balance(gameId, adaId)).toBe(-1000);
  });

  it("follows a correction to who played", async () => {
    const { gameId, adaId } = await scene();
    const id = await match(gameId, -5, [adaId]);
    await db.update(responses).set({ status: "out" }).where(eq(responses.fixtureId, id));
    expect(await balance(gameId, adaId)).toBe(0);
  });

  it("does not multiply matches by payments", async () => {
    const { cookie, gameId, adaId } = await scene();
    for (const days of [1, 2, 3]) await match(gameId, -days * DAY, [adaId]);
    for (const amount of ["2", "3"]) await post(playerPaymentActionPath(gameId, adaId, "payment"), cookie, { amount });
    expect(await balance(gameId, adaId)).toBe(-1000);
  });
});

describe("setting up", () => {
  const untracked = { matchPricePence: null, paymentsFrom: null };
  const day = (hours: number) => kickoffIn(hours).toISOString().slice(0, 10);

  it("previews without writing, then records only the differences", async () => {
    const { cookie, ownerId, gameId, adaId } = await scene(untracked);
    await match(gameId, -5 * DAY, [adaId, ownerId], { matchPricePence: null });
    await match(gameId, -4 * DAY, [adaId], { matchPricePence: null });
    await match(gameId, -40 * DAY, [adaId], { matchPricePence: null });
    const redirect = await get(paymentsPath(gameId), cookie);
    expect(redirect.headers.get("location")).toBe(paymentsSetupPath(gameId));

    const html = await (await get(`${paymentsSetupPath(gameId)}?price=5&from=${day(-20 * DAY)}`, cookie)).text();
    expect(html).toContain("2 matches, £10");
    expect((await db.select().from(games))[0]!.paymentsFrom).toBeNull();
    const asOf = /name="asOf" value="(\d+)"/.exec(html)![1]!;

    const done = await post(paymentsSetupPath(gameId), cookie, {
      price: "5", from: day(-20 * DAY), asOf, [`owes.${adaId}`]: "10.00", [`owes.${ownerId}`]: "-10", "owes.stranger": "99",
    });
    expect(done.status).toBe(303);
    expect(await balance(gameId, adaId)).toBe(-1000);
    expect(await balance(gameId, ownerId)).toBe(1000);
    const entries = await db.select().from(paymentEntries);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ playerId: ownerId, reason: "opening_balance", amountPence: 1500 });
  });

  it("still charges for a match that kicked off while the form was open", async () => {
    const { ownerId, gameId, adaId } = await scene(untracked);
    await match(gameId, -2, [adaId], { matchPricePence: null });
    const [game] = await db.select().from(games);
    await setUpPayments({ db, game: game!, actorPlayerId: ownerId, now: NOW, pricePence: 500, from: FROM, asOf: kickoffIn(-3), owes: new Map([[adaId, 0]]) });
    expect(await balance(gameId, adaId)).toBe(-500);
  });

  it("refuses a bad amount and keeps what was typed", async () => {
    const { cookie, gameId, adaId } = await scene(untracked);
    const response = await post(paymentsSetupPath(gameId), cookie, { price: "5", from: day(-20 * DAY), asOf: String(Date.now()), [`owes.${adaId}`]: "lots" });
    expect(response.status).toBe(422);
    const html = await response.text();
    expect(html).toContain('value="lots" aria-invalid="true"');
    expect(await db.select().from(paymentEntries)).toHaveLength(0);
  });

  it.each(["", "2026-02-30", "2999-01-01"])("refuses the start date %j", async (from) => {
    const { cookie, gameId } = await scene(untracked);
    expect((await get(`${paymentsSetupPath(gameId)}?price=5&from=${from}`, cookie)).status).toBe(422);
  });

  it("can be run again until something is recorded, replacing the opening balances", async () => {
    const { cookie, gameId, adaId } = await scene(untracked);
    await match(gameId, -5 * DAY, [adaId], { matchPricePence: null });
    const again = (owes: string, price = "5") =>
      post(paymentsSetupPath(gameId), cookie, { price, from: day(-20 * DAY), asOf: String(Date.now()), [`owes.${adaId}`]: owes });
    await again("20");
    await again("7", "6");
    expect(await balance(gameId, adaId)).toBe(-700);
    await post(playerPaymentActionPath(gameId, adaId, "payment"), cookie, { amount: "7" });
    await again("50");
    expect(await balance(gameId, adaId)).toBe(0);
    expect((await get(paymentsSetupPath(gameId), cookie)).headers.get("location")).toBe(paymentsPath(gameId));
  });
});

describe("the price", () => {
  it("changes matches that haven't kicked off, open ones included, and no others", async () => {
    const { cookie, gameId } = await scene();
    const past = await match(gameId, -5, []);
    const open = await match(gameId, 5, [], { lifecycle: "open" });
    expect((await post(paymentsPricePath(gameId), cookie, { price: "6.50" })).status).toBe(303);
    const prices = new Map((await db.select().from(fixtures)).map((row) => [row.id, row.matchPricePence]));
    expect(prices.get(past)).toBe(500);
    expect(prices.get(open)).toBe(650);
    expect((await post(paymentsPricePath(gameId), cookie, { price: "x" })).status).toBe(422);
  });

  it("reaches new fixtures, and survives an edit of the game", async () => {
    const { gameId, ownerId } = await scene({ recurrenceStartDate: "2026-01-01" });
    const [game] = await db.select().from(games);
    await materialiseGame(db, game!, NOW);
    await updateGame({ db, game: game!, values: { ...game!, kickoffTime: "20:00" }, actorPlayerId: ownerId, now: NOW });
    const rows = await db.select().from(fixtures).where(eq(fixtures.gameId, gameId));
    expect(rows.length).toBeGreaterThan(3);
    expect(new Set(rows.map((row) => row.matchPricePence))).toEqual(new Set([500]));
  });
});

describe("a player's payments page", () => {
  const act = (s: Scene, action: PlayerPaymentAction, body: Record<string, string>) =>
    post(playerPaymentActionPath(s.gameId, s.adaId, action), s.cookie, body);

  it("settles, and the same form sent twice counts once", async () => {
    const s = await scene();
    await match(s.gameId, -5, [s.adaId]);
    const html = await (await get(playerPaymentsPath(s.gameId, s.adaId), s.cookie)).text();
    expect(html).toContain("Owes £5");
    const entryId = /name="entryId" value="([^"]+)"/.exec(html)![1]!;
    await Promise.all([act(s, "payment", { amount: "5.00", entryId }), act(s, "payment", { amount: "5.00", entryId })]);
    expect(await balance(s.gameId, s.adaId)).toBe(0);
    expect(await db.select().from(auditLog).where(eq(auditLog.action, "game.payment_recorded"))).toHaveLength(1);
    // The back button and a different amount is a second payment, not a repeat.
    await act(s, "payment", { amount: "20", entryId });
    expect(await balance(s.gameId, s.adaId)).toBe(2000);
  });

  it("records a payment again from the same form once the first was undone", async () => {
    const s = await scene();
    const entryId = crypto.randomUUID();
    await act(s, "payment", { amount: "5", entryId });
    await act(s, "reverse", { entryId });
    await act(s, "payment", { amount: "5", entryId });
    expect(await balance(s.gameId, s.adaId)).toBe(500);
  });

  it("writes off, corrects both ways, and undoes without deleting", async () => {
    const s = await scene();
    await match(s.gameId, -5, [s.adaId]);
    await act(s, "correction", { amount: "5", effect: "less", reason: "write_off" });
    expect(await balance(s.gameId, s.adaId)).toBe(0);
    await act(s, "correction", { amount: "3", effect: "more", reason: "other", note: "Bib <fine>" });
    expect(await balance(s.gameId, s.adaId)).toBe(-300);
    const [fine] = await db.select().from(paymentEntries).where(eq(paymentEntries.reason, "other"));
    await act(s, "reverse", { entryId: fine!.id });
    expect(await balance(s.gameId, s.adaId)).toBe(0);
    const html = await (await get(playerPaymentsPath(s.gameId, s.adaId), s.cookie)).text();
    expect(html).toContain("Written off");
    expect(html).toContain("Bib &lt;fine&gt;");
    expect(html).toContain("<s>−£3</s>");
    expect(html).toContain("All square");
  });

  it.each([
    ["payment", { amount: "0" }], ["payment", { amount: "abc" }],
    ["correction", { amount: "5", reason: "other" }], ["correction", { amount: "5", effect: "more", reason: "write_off" }],
  ] as const)("refuses a bad %s %j", async (action, body) => {
    const s = await scene();
    expect((await act(s, action, body)).status).toBe(422);
    expect(await db.select().from(paymentEntries)).toHaveLength(0);
  });

  it("lets a player off one match, for exactly its price and only while they're in", async () => {
    const s = await scene();
    const fixtureId = await match(s.gameId, -5, [s.adaId], { matchPricePence: 700 });
    await act(s, "no-charge", { fixtureId });
    await act(s, "no-charge", { fixtureId });
    expect(await balance(s.gameId, s.adaId)).toBe(0);
    await db.update(responses).set({ status: "out" }).where(eq(responses.fixtureId, fixtureId));
    expect(await balance(s.gameId, s.adaId)).toBe(0);
    expect(await (await get(playerPaymentsPath(s.gameId, s.adaId), s.cookie)).text()).toContain("Not counted");
    expect((await act(s, "no-charge", { fixtureId })).status).toBe(404);
  });

  it("agrees with the balances page", async () => {
    const s = await scene();
    const waived = await match(s.gameId, -50, [s.adaId]);
    await match(s.gameId, -26, [s.adaId], { matchPricePence: 650 });
    await act(s, "no-charge", { fixtureId: waived });
    await act(s, "payment", { amount: "2.25" });
    expect(await balance(s.gameId, s.adaId)).toBe(-425);
    for (const path of [paymentsPath(s.gameId), playerPaymentsPath(s.gameId, s.adaId)]) {
      expect(await (await get(path, s.cookie)).text()).toContain("Owes £4.25");
    }
  });
});

describe("the fixture page", () => {
  it("takes payment from kickoff, once, and shows who is covered", async () => {
    const s = await scene();
    const bo = await insertPlayer(db, { name: "Bo Lind" });
    await insertMembership(db, s.gameId, bo);
    await post(playerPaymentActionPath(s.gameId, bo, "payment"), s.cookie, { amount: "30" });
    const guest = await insertPlayer(db, { name: "Sam", email: null, isGuest: true });
    const fixtureId = await match(s.gameId, -1, [s.adaId, bo, guest], { lifecycle: "open" });
    const page = async () => (await get(fixturePath(s.gameId, fixtureId), s.cookie)).text();
    const before = await page();
    expect(before.match(/>Paid £5<\/button>/g)).toHaveLength(2);
    expect(before).toContain("Covered");

    for (const playerId of [s.adaId, s.adaId, guest]) {
      const response = await post(fixturePaymentsPath(s.gameId, fixtureId), s.cookie, { playerId, intent: "paid" });
      expect(response.headers.get("location")).toBe(`${fixturePath(s.gameId, fixtureId)}#payments`);
    }
    expect(await balance(s.gameId, s.adaId)).toBe(0);
    expect(await balance(s.gameId, guest)).toBe(0);
    expect(await page()).not.toContain(">Paid £5</button>");
  });

  it("says nothing before kickoff, when called off, or when tracking is off", async () => {
    const s = await scene();
    const ids = [
      await match(s.gameId, 5, [s.adaId], { lifecycle: "open" }),
      await match(s.gameId, -5, [s.adaId], { lifecycle: "cancelled" }),
      await match(s.gameId, -31 * DAY, [s.adaId]),
    ];
    for (const id of ids) {
      expect(await (await get(fixturePath(s.gameId, id), s.cookie)).text()).not.toContain('id="payments"');
      expect((await post(fixturePaymentsPath(s.gameId, id), s.cookie, { playerId: s.adaId, intent: "paid" })).status).toBe(404);
    }
  });
});

describe("who can see it", () => {
  it("is nobody but an organiser, and a player's own pages say nothing about money", async () => {
    const s = await scene();
    const other = await insertPlayer(db, { name: "Other Owner" });
    await insertMembership(db, s.gameId, other, { role: "owner" });
    const fixtureId = await match(s.gameId, -1, [s.ownerId, s.adaId], { lifecycle: "open" });
    // The signed-in person becomes an ordinary member.

    await db.update(memberships).set({ role: "player" }).where(and(eq(memberships.gameId, s.gameId), eq(memberships.playerId, s.ownerId)));

    for (const path of [paymentsPath(s.gameId), paymentsSetupPath(s.gameId), playerPaymentsPath(s.gameId, s.ownerId)]) {
      expect((await get(path, s.cookie)).status, path).toBe(404);
    }
    const posts = [
      paymentsSetupPath(s.gameId), paymentsPricePath(s.gameId), fixturePaymentsPath(s.gameId, fixtureId),
      ...(["payment", "correction", "no-charge", "reverse"] as const).map((a) => playerPaymentActionPath(s.gameId, s.ownerId, a)),
    ];
    for (const path of posts) {
      expect((await post(path, s.cookie, { amount: "5", price: "5", playerId: s.ownerId, intent: "paid" })).status, path).toBe(404);
      expect((await post(path, s.cookie, {}, "https://evil.example")).status, path).toBe(403);
    }
    expect(await db.select().from(paymentEntries)).toHaveLength(0);
    for (const path of [gamePath(s.gameId), fixturePath(s.gameId, fixtureId), "/app", "/app/account"]) {
      const response = await get(path, s.cookie);
      expect(response.status, path).toBe(200);
      const main = (await response.text()).replace(/<style>[\s\S]*?<\/style>/g, "");
      expect(main, path).not.toMatch(/£|payment|owes/i);
    }
  });

  it("hides the organiser's own view as a player too", async () => {
    const s = await scene();
    const fixtureId = await match(s.gameId, -1, [s.ownerId], { lifecycle: "open" });
    const html = await (await get(`${fixturePath(s.gameId, fixtureId)}?as=player`, s.cookie)).text();
    expect(html.replace(/<style>[\s\S]*?<\/style>/g, "")).not.toMatch(/£|payment/i);
  });

  it("404s for a player with no part in this game, and an entry on somebody else", async () => {
    const s = await scene();
    const stranger = await insertPlayer(db);
    expect((await get(playerPaymentsPath(s.gameId, stranger), s.cookie)).status).toBe(404);
    await post(playerPaymentActionPath(s.gameId, s.adaId, "payment"), s.cookie, { amount: "5" });
    const [entry] = await db.select().from(paymentEntries);
    expect((await post(playerPaymentActionPath(s.gameId, s.ownerId, "reverse"), s.cookie, { entryId: entry!.id })).status).toBe(404);
  });
});

describe("the balances page", () => {
  it("keeps a guest or a leaver only while money is outstanding, and works on an archived game", async () => {
    const s = await scene({ archivedAt: NOW });
    const guest = await insertPlayer(db, { name: "Sam Guest", email: null, isGuest: true });
    const left = await insertPlayer(db, { name: "Lee Gone" });
    await insertMembership(db, s.gameId, left, { active: false });
    await match(s.gameId, -5, [guest, left]);
    let html = await (await get(paymentsPath(s.gameId), s.cookie)).text();
    expect(html).toContain("Sam Guest (guest)");
    expect(html).toContain("Lee Gone (left)");
    expect(html).toContain("£10 owed");
    expect((await post(playerPaymentActionPath(s.gameId, guest, "payment"), s.cookie, { amount: "5" })).status).toBe(303);
    html = await (await get(paymentsPath(s.gameId), s.cookie)).text();
    expect(html).not.toContain("Sam Guest");
    expect(html).toContain("Ada Okafor");
  });
});

it("erasing a player keeps the amount and drops the note and the name", async () => {
  const s = await scene();
  await post(playerPaymentActionPath(s.gameId, s.adaId, "payment"), s.cookie, { amount: "5", note: "Ada's cash" });
  await erasePlayer({ db, playerId: s.adaId, now: NOW, withdraw: () => Promise.reject(new Error("no fixtures to leave")) });
  const [entry] = await db.select().from(paymentEntries);
  expect(entry).toMatchObject({ amountPence: 500, note: null });
  const html = await (await get(paymentsPath(s.gameId), s.cookie)).text();
  expect(html).toContain("a former player");
  expect(html).not.toContain("Ada");
});
