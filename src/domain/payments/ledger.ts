import type { ChargedMatch, LedgerEntry } from "../../db/payment-queries.js";
import { displayName } from "../display-name.js";
import { correctionLabel } from "./entry.js";

/** One line of a player's payment history (M70). */
export interface LedgerLine {
  at: Date;
  title: string;
  /** Who recorded it. Null on a match, which nobody recorded here. */
  by: string | null;
  note: string | null;
  /** The match this entry was recorded against, when the line is not that match. */
  matchAt: Date | null;
  /** Signed, positive in the player's favour. */
  amountPence: number;
  /** Shown struck through and left out of the balance. */
  undone: boolean;
  action: { kind: "no-charge"; fixtureId: string } | { kind: "undo"; entryId: string } | null;
}

/**
 * Matches and entries as one list, newest first.
 *
 * A live "no charge" is folded into its match rather than listed beside it, so
 * one act is one line. When its match is no longer charged — the player was
 * marked out afterwards — it stands alone and says it counts for nothing.
 */
export function buildLedger(matches: readonly ChargedMatch[], entries: readonly LedgerEntry[]): LedgerLine[] {
  const folded = new Set(matches.map((match) => match.waiverId).filter((id) => id !== null));

  const lines: LedgerLine[] = matches.map((match) => ({
    at: match.kicksOffAt,
    title: match.waiverId === null ? "Played" : "Played — no charge",
    by: null,
    note: null,
    matchAt: null,
    amountPence: match.waiverId === null ? -match.pricePence : 0,
    undone: false,
    action:
      match.waiverId !== null
        ? { kind: "undo", entryId: match.waiverId }
        : match.pricePence > 0
          ? { kind: "no-charge", fixtureId: match.fixtureId }
          : null,
  }));

  for (const entry of entries) {
    if (folded.has(entry.id)) continue;
    const undone = entry.reversedAt !== null;
    const stranded = entry.reason === "no_charge" && !undone;
    lines.push({
      at: entry.createdAt,
      title: entry.kind === "payment" ? "Paid" : correctionLabel(entry.reason),
      by: displayName(entry.createdBy.name, entry.createdBy.erasedAt),
      note: stranded ? "Not counted: they aren't down as playing in that match." : entry.note,
      matchAt: entry.fixtureKicksOffAt,
      amountPence: entry.amountPence,
      undone,
      action: undone ? null : { kind: "undo", entryId: entry.id },
    });
  }

  return lines.sort((a, b) => b.at.getTime() - a.at.getTime());
}

/** What the page's lines add up to. The same sum `listBalances` does in SQL. */
export function ledgerBalance(lines: readonly LedgerLine[]): number {
  return lines.reduce((sum, line) => (line.undone ? sum : sum + line.amountPence), 0);
}
