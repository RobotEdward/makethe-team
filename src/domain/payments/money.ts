/** The most one amount may be: £10,000. Above it, a typo is likelier than a debt. */
export const MAX_AMOUNT_PENCE = 1_000_000;

const AMOUNT = /^(\d{1,5})(?:\.(\d{1,2}))?$/;

/**
 * Pence from what somebody typed, or null if it is not an amount.
 *
 * Built from the digits, never `Number(x) * 100`: 4.35 * 100 is
 * 434.99999999999994, and a penny lost there never comes back.
 */
export function parsePence(input: unknown, options: { allowNegative?: boolean } = {}): number | null {
  if (typeof input !== "string") return null;
  let raw = input.replace(/[\s,£]/g, "").replace(/^−/, "-");
  const negative = raw.startsWith("-");
  if (negative) {
    if (options.allowNegative !== true) return null;
    raw = raw.slice(1);
  }
  const match = AMOUNT.exec(raw);
  if (match === null) return null;
  const pence = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (pence > MAX_AMOUNT_PENCE) return null;
  return negative && pence !== 0 ? -pence : pence;
}

/** "£5" or "£5.50". The sign is dropped: every caller says "owes" or "in credit" in words. */
export function formatPence(pence: number): string {
  const whole = Math.abs(pence);
  const pounds = Math.floor(whole / 100).toLocaleString("en-GB");
  return whole % 100 === 0 ? `£${pounds}` : `£${pounds}.${String(whole % 100).padStart(2, "0")}`;
}

/** A field's value: "5.00", "-5.00". No pound sign, no thousands separator. */
export function penceField(pence: number): string {
  const whole = Math.abs(pence);
  return `${pence < 0 ? "-" : ""}${Math.floor(whole / 100)}.${String(whole % 100).padStart(2, "0")}`;
}

/** "Owes £35", "£10 in credit", "All square". */
export function balanceWords(balancePence: number): string {
  if (balancePence < 0) return `Owes ${formatPence(balancePence)}`;
  if (balancePence > 0) return `${formatPence(balancePence)} in credit`;
  return "All square";
}
