import { and, eq, gt, gte, isNull, lt } from "drizzle-orm";
import { buildAuditInsert } from "../../db/audit.js";
import { chunk, INSERT_CHUNK_SIZE } from "../../db/chunk.js";
import type { Db } from "../../db/client.js";
import { listChargedMatches, listSetupRows, paymentsRestartable } from "../../db/payment-queries.js";
import { fixtures, games, paymentEntries } from "../../db/schema.js";
import { isUniqueViolation } from "../join-squad.js";
import type { CorrectionReason } from "./entry.js";

type Game = typeof games.$inferSelect;

interface Actor {
  db: Db;
  game: Game;
  actorPlayerId: string;
  now: Date;
}

/**
 * `duplicate` is a success as far as the organiser is concerned: what they
 * asked for is already recorded.
 */
export type RecordOutcome = "recorded" | "duplicate";

/**
 * Start tracking, or start again while nothing has been recorded yet (M70).
 *
 * `owes` is what the organiser says each person owes as of `asOf`, the moment
 * the list they were looking at was drawn up. Measuring matches to that moment
 * rather than to `now` is what stops a match that kicks off while the form is
 * open from being swallowed by the opening balance.
 */
export async function setUpPayments(
  params: Actor & { pricePence: number; from: Date; asOf: Date; owes: ReadonlyMap<string, number> },
): Promise<"done" | "already-in-use"> {
  const { db, game, actorPlayerId, now, pricePence, from, asOf, owes } = params;
  if (!(await paymentsRestartable(db, game.id))) return "already-in-use";

  const rows = await listSetupRows(db, game.id, from, asOf);
  const opening = rows.flatMap((row) => {
    const said = owes.get(row.playerId);
    if (said === undefined) return [];
    const amountPence = row.matches * pricePence - said;
    if (amountPence === 0) return [];
    return [
      {
        id: crypto.randomUUID(),
        gameId: game.id,
        playerId: row.playerId,
        kind: "correction" as const,
        reason: "opening_balance" as const,
        amountPence,
        createdByPlayerId: actorPlayerId,
        createdAt: now,
      },
    ];
  });

  await db.batch([
    db.update(games).set({ matchPricePence: pricePence, paymentsFrom: from }).where(eq(games.id, game.id)),
    db
      .update(fixtures)
      .set({ matchPricePence: pricePence })
      .where(and(eq(fixtures.gameId, game.id), gte(fixtures.kicksOffAt, from))),
    db
      .update(fixtures)
      .set({ matchPricePence: null })
      .where(and(eq(fixtures.gameId, game.id), lt(fixtures.kicksOffAt, from))),
    // Only opening balances can be live here, or this would not be restartable.
    db
      .update(paymentEntries)
      .set({ reversedAt: now, reversedByPlayerId: actorPlayerId })
      .where(and(eq(paymentEntries.gameId, game.id), isNull(paymentEntries.reversedAt))),
    ...chunk(opening, INSERT_CHUNK_SIZE).map((batch) => db.insert(paymentEntries).values(batch)),
    buildAuditInsert(db, {
      actorPlayerId,
      entityType: "game",
      entityId: game.id,
      action: "game.payments_set_up",
      before: { matchPricePence: game.matchPricePence, paymentsFrom: game.paymentsFrom },
      after: {
        matchPricePence: pricePence,
        paymentsFrom: from,
        openingBalances: opening.map(({ playerId, amountPence }) => ({ playerId, amountPence })),
      },
      now,
    }),
  ]);
  return "done";
}

/**
 * Change what a match costs from now on.
 *
 * Reaches every fixture that has not kicked off, `open` ones included. That is
 * wider than `updateGame`, which leaves an open fixture alone because its
 * terms are in somebody's inbox; no email mentions the price.
 */
export async function changeMatchPrice(params: Actor & { pricePence: number }): Promise<void> {
  const { db, game, actorPlayerId, now, pricePence } = params;
  if (game.matchPricePence === pricePence) return;
  await db.batch([
    db.update(games).set({ matchPricePence: pricePence }).where(eq(games.id, game.id)),
    db
      .update(fixtures)
      .set({ matchPricePence: pricePence })
      .where(and(eq(fixtures.gameId, game.id), gt(fixtures.kicksOffAt, now))),
    buildAuditInsert(db, {
      actorPlayerId,
      entityType: "game",
      entityId: game.id,
      action: "game.match_price_changed",
      before: { matchPricePence: game.matchPricePence },
      after: { matchPricePence: pricePence },
      now,
    }),
  ]);
}

interface NewEntry {
  /**
   * Minted when the form was drawn, so the same form sent twice is one entry.
   * Absent for entries tied to a match, which the unique index covers.
   */
  entryId?: string;
  playerId: string;
  kind: "payment" | "correction";
  reason: CorrectionReason | null;
  amountPence: number;
  fixtureId: string | null;
  note: string | null;
}

async function insertEntry(params: Actor & { entry: NewEntry }): Promise<RecordOutcome> {
  const { db, game, actorPlayerId, now, entry } = params;
  let id = entry.entryId ?? crypto.randomUUID();

  const [existing] = await db.select().from(paymentEntries).where(eq(paymentEntries.id, id));
  if (existing !== undefined) {
    const same =
      existing.reversedAt === null &&
      existing.gameId === game.id &&
      existing.playerId === entry.playerId &&
      existing.kind === entry.kind &&
      existing.amountPence === entry.amountPence;
    if (same) return "duplicate";
    // Back button, with a different amount or after an undo: a new entry from
    // an old form. Dropping it would lose money the organiser believes they
    // recorded.
    id = crypto.randomUUID();
  }

  try {
    await db.batch([
      db.insert(paymentEntries).values({
        id,
        gameId: game.id,
        playerId: entry.playerId,
        kind: entry.kind,
        reason: entry.reason,
        amountPence: entry.amountPence,
        fixtureId: entry.fixtureId,
        note: entry.note,
        createdByPlayerId: actorPlayerId,
        createdAt: now,
      }),
      buildAuditInsert(db, {
        actorPlayerId,
        entityType: "game",
        entityId: game.id,
        action: entry.kind === "payment" ? "game.payment_recorded" : "game.payment_corrected",
        after: {
          entryId: id,
          playerId: entry.playerId,
          reason: entry.reason,
          amountPence: entry.amountPence,
          fixtureId: entry.fixtureId,
        },
        now,
      }),
    ]);
  } catch (error) {
    // Two taps in flight at once both pass the read above. The index settles
    // it, and the batch takes the losing tap's audit row down with it.
    if (isUniqueViolation(error)) return "duplicate";
    throw error;
  }
  return "recorded";
}

export function recordPayment(
  params: Actor & { entryId?: string; playerId: string; amountPence: number; fixtureId?: string; note?: string | null },
): Promise<RecordOutcome> {
  const { entryId, playerId, amountPence, fixtureId = null, note = null, ...actor } = params;
  return insertEntry({
    ...actor,
    entry: { entryId, playerId, kind: "payment", reason: null, amountPence, fixtureId, note },
  });
}

export function recordCorrection(
  params: Actor & {
    entryId: string;
    playerId: string;
    reason: Exclude<CorrectionReason, "no_charge">;
    amountPence: number;
    note: string | null;
  },
): Promise<RecordOutcome> {
  const { entryId, playerId, reason, amountPence, note, ...actor } = params;
  return insertEntry({
    ...actor,
    entry: { entryId, playerId, kind: "correction", reason, amountPence, fixtureId: null, note },
  });
}

/** Let a player off one match. Null when that match is not one they are charged for. */
export async function recordNoCharge(
  params: Actor & { playerId: string; fixtureId: string },
): Promise<RecordOutcome | null> {
  const { playerId, fixtureId, ...actor } = params;
  const charged = await listChargedMatches(actor.db, actor.game, playerId, actor.now);
  if (!charged.some((match) => match.fixtureId === fixtureId)) return null;
  return insertEntry({
    ...actor,
    entry: { playerId, kind: "correction", reason: "no_charge", amountPence: 0, fixtureId, note: null },
  });
}

/** Undo one entry, keeping the row. False when there is no such entry on this player. */
export async function reverseEntry(params: Actor & { playerId: string; entryId: string }): Promise<boolean> {
  const { db, game, actorPlayerId, now, playerId, entryId } = params;
  const [entry] = await db
    .select()
    .from(paymentEntries)
    .where(
      and(eq(paymentEntries.id, entryId), eq(paymentEntries.gameId, game.id), eq(paymentEntries.playerId, playerId)),
    );
  if (entry === undefined) return false;
  if (entry.reversedAt !== null) return true;
  await db.batch([
    db
      .update(paymentEntries)
      .set({ reversedAt: now, reversedByPlayerId: actorPlayerId })
      .where(and(eq(paymentEntries.id, entryId), isNull(paymentEntries.reversedAt))),
    buildAuditInsert(db, {
      actorPlayerId,
      entityType: "game",
      entityId: game.id,
      action: "game.payment_reversed",
      before: { entryId, playerId, reason: entry.reason, amountPence: entry.amountPence, fixtureId: entry.fixtureId },
      now,
    }),
  ]);
  return true;
}
