/**
 * What an organiser can record against a player's balance (M70).
 *
 * `src/db/schema.ts` derives its column enums from these, and neither column
 * has a CHECK constraint, so anything that turns a stored value into words
 * needs a fallback — see `correctionLabel` below.
 */
export const PAYMENT_KINDS = ["payment", "correction"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];

export const CORRECTION_REASONS = ["no_charge", "write_off", "opening_balance", "other"] as const;
export type CorrectionReason = (typeof CORRECTION_REASONS)[number];

const REASON_LABELS: Record<CorrectionReason, string> = {
  no_charge: "No charge",
  write_off: "Written off",
  opening_balance: "Opening balance",
  other: "Correction",
};

export function correctionLabel(reason: CorrectionReason | null): string {
  return (reason === null ? undefined : REASON_LABELS[reason]) ?? "Correction";
}
