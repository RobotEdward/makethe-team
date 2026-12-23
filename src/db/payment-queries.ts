import { and, asc, eq, gte, isNotNull, isNull, lte, ne, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { CorrectionReason, PaymentKind } from "../domain/payments/entry.js";
import type { Db } from "./client.js";
import { fixtures, games, memberships, paymentEntries, players, responses } from "./schema.js";

type Game = typeof games.$inferSelect;

/**
 * The matches a player can be charged for (M70): they were in, it has kicked
 * off, tracking had started, and it was not called off.
 *
 * Kickoff rather than `lifecycle = 'played'`: the hourly sweep marks a fixture
 * played up to an hour after full time, and the money changes hands in that
 * hour.
 */
function chargeable(gameId: string, from: Date, asOf: Date): SQL | undefined {
  return and(
    eq(fixtures.gameId, gameId),
    eq(responses.status, "in"),
    ne(fixtures.lifecycle, "cancelled"),
    gte(fixtures.kicksOffAt, from),
    lte(fixtures.kicksOffAt, asOf),
  );
}

/** A live "no charge" on the same match and player as the row being read. */
const waiver = alias(paymentEntries, "waiver");
const waiverJoin = and(
  eq(waiver.fixtureId, responses.fixtureId),
  eq(waiver.playerId, responses.playerId),
  eq(waiver.reason, "no_charge"),
  isNull(waiver.reversedAt),
);

export interface PayerBalance {
  playerId: string;
  name: string;
  erasedAt: Date | null;
  isGuest: boolean;
  /** In the squad today. */
  active: boolean;
  matches: number;
  /** Negative when they owe. */
  balancePence: number;
}

/**
 * Everyone with a stake in this game's money, biggest debt first: the current
 * squad, plus anybody else — a guest, somebody who left — with a match or an
 * entry since tracking began.
 *
 * Three aggregates added up here rather than one join, because joining a
 * player's matches to their payments multiplies one by the other.
 */
export async function listBalances(db: Db, game: Game, asOf: Date): Promise<PayerBalance[]> {
  if (game.paymentsFrom === null) return [];
  const who = {
    playerId: players.id,
    name: players.name,
    erasedAt: players.erasedAt,
    isGuest: players.isGuest,
  };
  const [squad, charges, entries] = await Promise.all([
    db
      .select(who)
      .from(memberships)
      .innerJoin(players, eq(players.id, memberships.playerId))
      .where(and(eq(memberships.gameId, game.id), eq(memberships.active, true))),
    db
      .select({
        ...who,
        matches: sql<number>`count(*)`,
        pence: sql<number>`coalesce(sum(case when ${waiver.id} is null then coalesce(${fixtures.matchPricePence}, 0) else 0 end), 0)`,
      })
      .from(responses)
      .innerJoin(fixtures, eq(fixtures.id, responses.fixtureId))
      .innerJoin(players, eq(players.id, responses.playerId))
      .leftJoin(waiver, waiverJoin)
      .where(and(chargeable(game.id, game.paymentsFrom, asOf), isNotNull(fixtures.matchPricePence)))
      .groupBy(players.id),
    db
      .select({ ...who, pence: sql<number>`sum(${paymentEntries.amountPence})` })
      .from(paymentEntries)
      .innerJoin(players, eq(players.id, paymentEntries.playerId))
      .where(and(eq(paymentEntries.gameId, game.id), isNull(paymentEntries.reversedAt)))
      .groupBy(players.id),
  ]);

  const rows = new Map<string, PayerBalance>();
  const rowFor = (person: Pick<PayerBalance, "playerId" | "name" | "erasedAt" | "isGuest">, active = false) => {
    const found = rows.get(person.playerId);
    if (found !== undefined) return found;
    const { playerId, name, erasedAt, isGuest } = person;
    const row = { playerId, name, erasedAt, isGuest, active, matches: 0, balancePence: 0 };
    rows.set(playerId, row);
    return row;
  };
  for (const member of squad) rowFor(member, true);
  for (const charge of charges) {
    const row = rowFor(charge);
    row.matches = charge.matches;
    row.balancePence -= charge.pence;
  }
  for (const entry of entries) rowFor(entry).balancePence += entry.pence;

  return [...rows.values()].sort(
    (a, b) => a.balancePence - b.balancePence || a.name.localeCompare(b.name) || a.playerId.localeCompare(b.playerId),
  );
}

export interface SetupRow {
  playerId: string;
  name: string;
  erasedAt: Date | null;
  isGuest: boolean;
  matches: number;
}

/**
 * Who to ask about when tracking starts at `from`: the squad, and anybody else
 * who has played since. The squad includes people with no matches in that
 * time, because they may still owe for something before it.
 */
export async function listSetupRows(db: Db, gameId: string, from: Date, asOf: Date): Promise<SetupRow[]> {
  const who = { playerId: players.id, name: players.name, erasedAt: players.erasedAt, isGuest: players.isGuest };
  const [squad, played] = await Promise.all([
    db
      .select(who)
      .from(memberships)
      .innerJoin(players, eq(players.id, memberships.playerId))
      .where(and(eq(memberships.gameId, gameId), eq(memberships.active, true))),
    db
      .select({ ...who, matches: sql<number>`count(*)` })
      .from(responses)
      .innerJoin(fixtures, eq(fixtures.id, responses.fixtureId))
      .innerJoin(players, eq(players.id, responses.playerId))
      .where(chargeable(gameId, from, asOf))
      .groupBy(players.id),
  ]);
  const rows = new Map<string, SetupRow>(played.map((row) => [row.playerId, row]));
  for (const member of squad) if (!rows.has(member.playerId)) rows.set(member.playerId, { ...member, matches: 0 });
  return [...rows.values()].sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name));
}

/**
 * Whether setup may be run again. It re-prices every match and replaces the
 * opening balances, which is only safe while nothing has been recorded on top
 * of them.
 */
export async function paymentsRestartable(db: Db, gameId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: paymentEntries.id })
    .from(paymentEntries)
    .where(
      and(
        eq(paymentEntries.gameId, gameId),
        isNull(paymentEntries.reversedAt),
        sql`${paymentEntries.reason} is not 'opening_balance'`,
      ),
    )
    .limit(1);
  return row === undefined;
}

export interface ChargedMatch {
  fixtureId: string;
  kicksOffAt: Date;
  pricePence: number;
  /** The live "no charge" entry, if this match has been let off. */
  waiverId: string | null;
}

export interface LedgerEntry {
  id: string;
  kind: PaymentKind;
  reason: CorrectionReason | null;
  amountPence: number;
  fixtureId: string | null;
  fixtureKicksOffAt: Date | null;
  note: string | null;
  createdAt: Date;
  createdBy: { name: string; erasedAt: Date | null };
  reversedAt: Date | null;
}

export async function listChargedMatches(db: Db, game: Game, playerId: string, asOf: Date): Promise<ChargedMatch[]> {
  if (game.paymentsFrom === null) return [];
  const rows = await db
    .select({
      fixtureId: fixtures.id,
      kicksOffAt: fixtures.kicksOffAt,
      pricePence: fixtures.matchPricePence,
      waiverId: waiver.id,
    })
    .from(responses)
    .innerJoin(fixtures, eq(fixtures.id, responses.fixtureId))
    .leftJoin(waiver, waiverJoin)
    .where(and(chargeable(game.id, game.paymentsFrom, asOf), eq(responses.playerId, playerId)))
    .orderBy(asc(fixtures.kicksOffAt));
  return rows.flatMap((row) => (row.pricePence === null ? [] : [{ ...row, pricePence: row.pricePence }]));
}

export async function listLedgerEntries(db: Db, gameId: string, playerId: string): Promise<LedgerEntry[]> {
  const author = alias(players, "author");
  return db
    .select({
      id: paymentEntries.id,
      kind: paymentEntries.kind,
      reason: paymentEntries.reason,
      amountPence: paymentEntries.amountPence,
      fixtureId: paymentEntries.fixtureId,
      fixtureKicksOffAt: fixtures.kicksOffAt,
      note: paymentEntries.note,
      createdAt: paymentEntries.createdAt,
      createdBy: { name: author.name, erasedAt: author.erasedAt },
      reversedAt: paymentEntries.reversedAt,
    })
    .from(paymentEntries)
    .innerJoin(author, eq(author.id, paymentEntries.createdByPlayerId))
    .leftJoin(fixtures, eq(fixtures.id, paymentEntries.fixtureId))
    .where(and(eq(paymentEntries.gameId, gameId), eq(paymentEntries.playerId, playerId)))
    .orderBy(asc(paymentEntries.createdAt));
}

/** What has been recorded against one match, live entries only. */
export async function listMatchEntries(
  db: Db,
  fixtureId: string,
): Promise<{ playerId: string; kind: PaymentKind; amountPence: number }[]> {
  return db
    .select({ playerId: paymentEntries.playerId, kind: paymentEntries.kind, amountPence: paymentEntries.amountPence })
    .from(paymentEntries)
    .where(and(eq(paymentEntries.fixtureId, fixtureId), isNull(paymentEntries.reversedAt)));
}

/**
 * Somebody whose payments this game's organiser may open: in the squad, once
 * in the squad, or on one of its fixtures as a guest. Null for anybody else,
 * so a player id from another game cannot be probed (TR-18).
 */
export async function findPayer(
  db: Db,
  gameId: string,
  playerId: string,
): Promise<{ playerId: string; name: string; erasedAt: Date | null; isGuest: boolean } | null> {
  const [row] = await db
    .select({ playerId: players.id, name: players.name, erasedAt: players.erasedAt, isGuest: players.isGuest })
    .from(players)
    .where(
      and(
        eq(players.id, playerId),
        sql`(exists (select 1 from ${memberships} where ${memberships.playerId} = ${players.id} and ${memberships.gameId} = ${gameId})
          or exists (select 1 from ${responses} inner join ${fixtures} on ${fixtures.id} = ${responses.fixtureId}
            where ${responses.playerId} = ${players.id} and ${fixtures.gameId} = ${gameId}))`,
      ),
    )
    .limit(1);
  return row ?? null;
}
