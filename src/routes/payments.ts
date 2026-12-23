import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { Hono } from "hono";
import { wrongOrigin } from "../auth/origin.js";
import { paymentsPath, paymentsSetupPath, playerPaymentsPath } from "../auth/paths.js";
import { pageNav, requirePlayer } from "../auth/session.js";
import { getDb, type Db } from "../db/client.js";
import {
  findPayer,
  listBalances,
  listChargedMatches,
  listLedgerEntries,
  listMatchEntries,
  listSetupRows,
  paymentsRestartable,
} from "../db/payment-queries.js";
import { findGameForOwner } from "../db/queries.js";
import { fixtures, games } from "../db/schema.js";
import { displayName } from "../domain/display-name.js";
import { localDateToday } from "../domain/game-form.js";
import { buildLedger, ledgerBalance } from "../domain/payments/ledger.js";
import { parsePence, penceField } from "../domain/payments/money.js";
import {
  changeMatchPrice,
  recordCorrection,
  recordNoCharge,
  recordPayment,
  reverseEntry,
  setUpPayments,
} from "../domain/payments/record.js";
import { LocalTimeError, parseLocalDate } from "../domain/time/local.js";
import { formatLocalShortDate, toUtc } from "../domain/time/zone.js";
import type { AppEnv } from "../env.js";
import { renderNotFoundPage } from "../views/not-found.js";
import {
  fixturePaymentsAnchor,
  renderPaymentsPage,
  renderPaymentsSetupPage,
  renderPlayerPaymentsPage,
  type FixturePaymentsParams,
  type PaymentsSetupPageParams,
  type PlayerPaymentsPageParams,
} from "../views/payments.js";

/**
 * Tracking who has paid (M70). Every handler asks `findGameForOwner` for
 * itself and answers 404 to anybody else (TR-18).
 *
 * **No player ever sees any of this**, on their own pages or anybody's: a
 * balance on show is a request to pay, and organisers collect when they are
 * ready to.
 */
export const paymentsRoutes = new Hono<AppEnv>();

type Game = typeof games.$inferSelect;
/** A game with payments set up: both columns are written together. */
type TrackedGame = Game & { matchPricePence: number; paymentsFrom: Date };

const BAD_AMOUNT = "Give an amount in pounds, like 5 or 7.50.";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const MAX_NOTE_LENGTH = 200;
/** How long a setup list may sit open before it has to be drawn up again. */
const SETUP_LIST_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function isTracked(game: Game): game is TrackedGame {
  return game.matchPricePence !== null && game.paymentsFrom !== null;
}

const notFound = (c: Context<AppEnv>) => c.html(renderNotFoundPage(), 404);

const str = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

async function loadGame(c: Context<AppEnv>) {
  const db = getDb(c.env.DB);
  const actorPlayerId = c.get("player")!.id;
  const game = await findGameForOwner(db, c.req.param("id") ?? "", actorPlayerId);
  return game === null ? null : { db, game, actorPlayerId, now: new Date(Date.now()) };
}

/** The game, and somebody whose payments its organiser may touch. */
async function loadPayer(c: Context<AppEnv>) {
  const loaded = await loadGame(c);
  if (loaded === null || !isTracked(loaded.game)) return null;
  const payer = await findPayer(loaded.db, loaded.game.id, c.req.param("playerId") ?? "");
  return payer === null ? null : { ...loaded, game: loaded.game, payer };
}

function tagFor(person: { isGuest: boolean; active?: boolean }): string | null {
  if (person.isGuest) return "guest";
  return person.active === false ? "left" : null;
}

async function paymentsPage(
  c: Context<AppEnv>,
  loaded: { db: Db; game: TrackedGame; now: Date },
  refusal: { problem?: string; priceValue?: string } = {},
) {
  const { db, game, now } = loaded;
  const [balances, restartable] = await Promise.all([listBalances(db, game, now), paymentsRestartable(db, game.id)]);
  return c.html(
    renderPaymentsPage({
      nav: pageNav(c, "games"),
      gameId: game.id,
      gameName: game.name,
      pricePence: game.matchPricePence,
      sinceLocal: formatLocalShortDate(game.paymentsFrom, game.timezone),
      restartable,
      // Settled guests and leavers drop off, or a year of one-off guests
      // buries the squad.
      rows: balances
        .filter((row) => row.active || row.balancePence !== 0)
        .map((row) => ({
          playerId: row.playerId,
          name: displayName(row.name, row.erasedAt),
          tag: tagFor(row),
          matches: row.matches,
          balancePence: row.balancePence,
        })),
      ...refusal,
    }),
    refusal.problem === undefined ? 200 : 422,
  );
}

paymentsRoutes.get("/g/:id/payments", requirePlayer, async (c) => {
  const loaded = await loadGame(c);
  if (loaded === null) return notFound(c);
  if (!isTracked(loaded.game)) return c.redirect(paymentsSetupPath(loaded.game.id), 303);
  return paymentsPage(c, { ...loaded, game: loaded.game });
});

/** Local midnight on a day that has begun, or null. */
function parseStart(input: string, timezone: string, now: Date): Date | null {
  try {
    const start = toUtc({ ...parseLocalDate(input), hour: 0, minute: 0, second: 0 }, timezone);
    return start <= now ? start : null;
  } catch (error) {
    if (error instanceof LocalTimeError) return null;
    throw error;
  }
}

async function setupPage(
  c: Context<AppEnv>,
  loaded: { db: Db; game: Game; now: Date },
  input: { price: string; from: string; asOf: Date; owes?: Record<string, unknown>; problem?: string },
) {
  const { db, game, now } = loaded;
  const pricePence = parsePence(input.price);
  const from = parseStart(input.from, game.timezone, now);
  const problem =
    input.problem ??
    (pricePence === null
      ? BAD_AMOUNT
      : from === null
        ? "Pick a start date that isn't in the future."
        : undefined);

  let preview: PaymentsSetupPageParams["preview"];
  if (pricePence !== null && from !== null) {
    const rows = await listSetupRows(db, game.id, from, input.asOf);
    preview = {
      asOf: input.asOf,
      rows: rows.map((row) => {
        const pence = row.matches * pricePence;
        const typed = input.owes?.[`owes.${row.playerId}`];
        return {
          playerId: row.playerId,
          name: displayName(row.name, row.erasedAt),
          tag: tagFor(row),
          matches: row.matches,
          pence,
          value: typeof typed === "string" ? typed : penceField(pence),
          invalid: typeof typed === "string" && parsePence(typed, { allowNegative: true }) === null,
        };
      }),
    };
  }
  return c.html(
    renderPaymentsSetupPage({
      nav: pageNav(c, "games"),
      gameId: game.id,
      gameName: game.name,
      price: input.price,
      from: input.from,
      latest: localDateToday(now, game.timezone),
      problem,
      preview,
    }),
    problem === undefined ? 200 : 422,
  );
}

paymentsRoutes.get("/g/:id/payments/setup", requirePlayer, async (c) => {
  const loaded = await loadGame(c);
  if (loaded === null) return notFound(c);
  const { db, game, now } = loaded;
  if (isTracked(game) && !(await paymentsRestartable(db, game.id))) return c.redirect(paymentsPath(game.id), 303);

  const price = c.req.query("price");
  const from = c.req.query("from");
  if (price === undefined || from === undefined) {
    // First arrival: an empty form, or the current settings when starting again.
    return c.html(
      renderPaymentsSetupPage({
        nav: pageNav(c, "games"),
        gameId: game.id,
        gameName: game.name,
        price: game.matchPricePence === null ? "" : penceField(game.matchPricePence),
        from: game.paymentsFrom === null ? "" : localDateToday(game.paymentsFrom, game.timezone),
        latest: localDateToday(now, game.timezone),
      }),
    );
  }
  return setupPage(c, loaded, { price: price.trim(), from: from.trim(), asOf: now });
});

paymentsRoutes.post("/g/:id/payments/setup", requirePlayer, async (c) => {
  if (wrongOrigin(c)) return c.text("Forbidden", 403);
  const loaded = await loadGame(c);
  if (loaded === null) return notFound(c);
  const { game, now } = loaded;

  const form = await c.req.parseBody();
  const price = str(form["price"]);
  const fromInput = str(form["from"]);
  const pricePence = parsePence(price);
  const from = parseStart(fromInput, game.timezone, now);
  const asOfMs = /^\d{1,15}$/.test(str(form["asOf"])) ? Number(str(form["asOf"])) : NaN;
  const age = now.getTime() - asOfMs;
  if (!(age >= 0 && age <= SETUP_LIST_MAX_AGE_MS)) {
    return setupPage(c, loaded, { price, from: fromInput, asOf: now, problem: "That list was out of date. Here it is again — check it and start." });
  }
  const asOf = new Date(asOfMs);
  if (pricePence === null || from === null) return setupPage(c, loaded, { price, from: fromInput, asOf, owes: form });

  const owes = new Map<string, number>();
  for (const [key, value] of Object.entries(form)) {
    if (!key.startsWith("owes.")) continue;
    const pence = parsePence(value, { allowNegative: true });
    if (pence === null) {
      return setupPage(c, loaded, { price, from: fromInput, asOf, owes: form, problem: "One of the amounts needs another look. Use pounds, like 5 or 7.50." });
    }
    owes.set(key.slice("owes.".length), pence);
  }

  await setUpPayments({ ...loaded, pricePence, from, asOf, owes });
  // Also where "already in use" lands: the balances page is the answer to it.
  return c.redirect(paymentsPath(game.id), 303);
});

paymentsRoutes.post("/g/:id/payments/price", requirePlayer, async (c) => {
  if (wrongOrigin(c)) return c.text("Forbidden", 403);
  const loaded = await loadGame(c);
  if (loaded === null || !isTracked(loaded.game)) return notFound(c);
  const priceValue = str((await c.req.parseBody())["price"]);
  const pricePence = parsePence(priceValue);
  if (pricePence === null) return paymentsPage(c, { ...loaded, game: loaded.game }, { problem: BAD_AMOUNT, priceValue });
  await changeMatchPrice({ ...loaded, pricePence });
  return c.redirect(paymentsPath(loaded.game.id), 303);
});

type LoadedPayer = NonNullable<Awaited<ReturnType<typeof loadPayer>>>;

async function playerPage(
  c: Context<AppEnv>,
  { db, game, payer, now }: LoadedPayer,
  refusal: Pick<PlayerPaymentsPageParams, "problem" | "values" | "refused"> = {},
) {
  const [matches, entries] = await Promise.all([
    listChargedMatches(db, game, payer.playerId, now),
    listLedgerEntries(db, game.id, payer.playerId),
  ]);
  const lines = buildLedger(matches, entries);
  return c.html(
    renderPlayerPaymentsPage({
      nav: pageNav(c, "games"),
      gameId: game.id,
      gameName: game.name,
      timezone: game.timezone,
      playerId: payer.playerId,
      playerName: displayName(payer.name, payer.erasedAt),
      tag: tagFor(payer),
      balancePence: ledgerBalance(lines),
      lines,
      entryIds: {
        settle: crypto.randomUUID(),
        payment: crypto.randomUUID(),
        writeOff: crypto.randomUUID(),
        correction: crypto.randomUUID(),
      },
      ...refusal,
    }),
    refusal.problem === undefined ? 200 : 422,
  );
}

paymentsRoutes.get("/g/:id/payments/player/:playerId", requirePlayer, async (c) => {
  const loaded = await loadPayer(c);
  return loaded === null ? notFound(c) : playerPage(c, loaded);
});

/** The amount, note and form id both money forms carry. */
function readMoneyForm(form: Record<string, unknown>) {
  const amount = str(form["amount"]);
  const note = str(form["note"]);
  const entryId = str(form["entryId"]);
  const pence = parsePence(amount);
  const problem =
    pence === null || pence === 0
      ? BAD_AMOUNT
      : note.length > MAX_NOTE_LENGTH
        ? `Keep the note under ${MAX_NOTE_LENGTH} characters.`
        : undefined;
  return {
    problem,
    pence: pence ?? 0,
    note: note === "" ? null : note,
    // A malformed id only loses the double-tap protection, never the payment.
    entryId: UUID.test(entryId) ? entryId : crypto.randomUUID(),
    values: { amount, note },
  };
}

paymentsRoutes.post("/g/:id/payments/player/:playerId/payment", requirePlayer, async (c) => {
  if (wrongOrigin(c)) return c.text("Forbidden", 403);
  const loaded = await loadPayer(c);
  if (loaded === null) return notFound(c);
  const { problem, pence, note, entryId, values } = readMoneyForm(await c.req.parseBody());
  if (problem !== undefined) return playerPage(c, loaded, { problem, values, refused: "payment" });
  await recordPayment({ ...loaded, entryId, playerId: loaded.payer.playerId, amountPence: pence, note });
  return c.redirect(playerPaymentsPath(loaded.game.id, loaded.payer.playerId), 303);
});

paymentsRoutes.post("/g/:id/payments/player/:playerId/correction", requirePlayer, async (c) => {
  if (wrongOrigin(c)) return c.text("Forbidden", 403);
  const loaded = await loadPayer(c);
  if (loaded === null) return notFound(c);
  const form = await c.req.parseBody();
  const { problem, pence, note, entryId, values } = readMoneyForm(form);
  const writeOff = str(form["reason"]) === "write_off";
  const effect = str(form["effect"]);
  // A write-off only ever helps the player, and an unknown effect is refused
  // rather than guessed: the wrong guess doubles the error being corrected.
  const refused =
    problem ?? (effect === "less" || (effect === "more" && !writeOff) ? undefined : "Say whether they owe less or more.");
  if (refused !== undefined) return playerPage(c, loaded, { problem: refused, values, refused: "correction" });
  await recordCorrection({
    ...loaded,
    entryId,
    playerId: loaded.payer.playerId,
    reason: writeOff ? "write_off" : "other",
    amountPence: effect === "less" ? pence : -pence,
    note,
  });
  return c.redirect(playerPaymentsPath(loaded.game.id, loaded.payer.playerId), 303);
});

paymentsRoutes.post("/g/:id/payments/player/:playerId/no-charge", requirePlayer, async (c) => {
  if (wrongOrigin(c)) return c.text("Forbidden", 403);
  const loaded = await loadPayer(c);
  if (loaded === null) return notFound(c);
  const fixtureId = str((await c.req.parseBody())["fixtureId"]);
  const outcome = await recordNoCharge({ ...loaded, playerId: loaded.payer.playerId, fixtureId });
  if (outcome === null) return notFound(c);
  return c.redirect(playerPaymentsPath(loaded.game.id, loaded.payer.playerId), 303);
});

paymentsRoutes.post("/g/:id/payments/player/:playerId/reverse", requirePlayer, async (c) => {
  if (wrongOrigin(c)) return c.text("Forbidden", 403);
  const loaded = await loadPayer(c);
  if (loaded === null) return notFound(c);
  const entryId = str((await c.req.parseBody())["entryId"]);
  if (!(await reverseEntry({ ...loaded, playerId: loaded.payer.playerId, entryId }))) return notFound(c);
  return c.redirect(playerPaymentsPath(loaded.game.id, loaded.payer.playerId), 303);
});

/**
 * The fixture page's payments section, or undefined when there is nothing to
 * collect: tracking is off or began later, it has not kicked off, it was
 * called off, or it was free.
 */
export async function fixturePaymentsParams(
  db: Db,
  game: Game,
  fixture: typeof fixtures.$inferSelect,
  squad: readonly { playerId: string; name: string; erasedAt: Date | null; status: string }[],
  now: Date,
): Promise<FixturePaymentsParams | undefined> {
  const pricePence = fixture.matchPricePence;
  if (!isTracked(game) || pricePence === null || pricePence === 0) return undefined;
  if (fixture.lifecycle === "cancelled" || fixture.kicksOffAt > now || fixture.kicksOffAt < game.paymentsFrom) {
    return undefined;
  }
  const [balances, entries] = await Promise.all([listBalances(db, game, now), listMatchEntries(db, fixture.id)]);
  const balanceOf = new Map(balances.map((row) => [row.playerId, row.balancePence]));
  return {
    pricePence,
    rows: squad
      .filter((member) => member.status === "in")
      .map((member) => {
        const balancePence = balanceOf.get(member.playerId) ?? 0;
        const mine = entries.filter((entry) => entry.playerId === member.playerId);
        const paid = mine.find((entry) => entry.kind === "payment");
        return {
          playerId: member.playerId,
          name: displayName(member.name, member.erasedAt),
          balancePence,
          state:
            paid !== undefined
              ? { kind: "paid", pence: paid.amountPence }
              : mine.length > 0
                ? { kind: "no-charge" }
                : balancePence >= 0
                  ? { kind: "covered" }
                  : { kind: "owes" },
        };
      }),
  };
}

paymentsRoutes.post("/g/:id/f/:fixtureId/payments", requirePlayer, async (c) => {
  if (wrongOrigin(c)) return c.text("Forbidden", 403);
  const loaded = await loadGame(c);
  if (loaded === null || !isTracked(loaded.game)) return notFound(c);
  const { db, game, now } = loaded;
  const [fixture] = await db
    .select()
    .from(fixtures)
    .where(and(eq(fixtures.id, c.req.param("fixtureId")), eq(fixtures.gameId, game.id)));
  if (fixture === undefined) return notFound(c);

  const form = await c.req.parseBody();
  const playerId = str(form["playerId"]);
  const intent = str(form["intent"]);
  // Somebody not charged for this match has nothing to pay for here, which
  // covers a stranger's id, a player marked out, and a match yet to start.
  const charged = (await listChargedMatches(db, game, playerId, now)).find((match) => match.fixtureId === fixture.id);
  if (charged === undefined || charged.pricePence === 0) return notFound(c);

  if (intent === "paid") {
    await recordPayment({ ...loaded, playerId, amountPence: charged.pricePence, fixtureId: fixture.id });
  } else if (intent === "no-charge") {
    await recordNoCharge({ ...loaded, playerId, fixtureId: fixture.id });
  } else {
    return notFound(c);
  }
  return c.redirect(fixturePaymentsAnchor(game.id, fixture.id), 303);
});
