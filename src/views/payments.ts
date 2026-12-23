import {
  fixturePath,
  fixturePaymentsPath,
  gamePath,
  paymentsPath,
  paymentsPricePath,
  paymentsSetupPath,
  playerPaymentActionPath,
  playerPaymentsPath,
} from "../auth/paths.js";
import type { LedgerLine } from "../domain/payments/ledger.js";
import { balanceWords, formatPence, penceField } from "../domain/payments/money.js";
import { formatLocalShortDate } from "../domain/time/zone.js";
import { escapeHtml, layout, type PageNav } from "./layout.js";
import { FORM_CSS, PAYMENTS_CSS } from "./styles.js";

const matchesWords = (n: number): string => `${n} ${n === 1 ? "match" : "matches"}`;

function balance(pence: number): string {
  return `<span class="pay-amount${pence < 0 ? " pay-owes" : ""}">${escapeHtml(balanceWords(pence))}</span>`;
}

function problemLine(problem: string | undefined): string {
  return problem === undefined ? "" : `<p class="problem">${escapeHtml(problem)}</p>`;
}

export interface PaymentsPageParams {
  nav: PageNav;
  gameId: string;
  gameName: string;
  pricePence: number;
  /** Already formatted in the game's timezone (TR-5). */
  sinceLocal: string;
  rows: readonly { playerId: string; name: string; tag: string | null; matches: number; balancePence: number }[];
  /** Nothing recorded yet, so setup can still be run again. */
  restartable: boolean;
  /** Whatever was typed, when a new price was refused. */
  priceValue?: string;
  problem?: string;
}

/** Who owes what (M70), biggest debt first. Organiser only. */
export function renderPaymentsPage(params: PaymentsPageParams): string {
  const { gameId, gameName, rows } = params;
  const owed = rows.reduce((sum, row) => sum + Math.min(row.balancePence, 0), 0);
  const credit = rows.reduce((sum, row) => sum + Math.max(row.balancePence, 0), 0);

  const list = rows
    .map(
      (row) => `<li><a class="pay-row" href="${escapeHtml(playerPaymentsPath(gameId, row.playerId))}">
        <span><span class="pay-name">${escapeHtml(row.name)}${row.tag === null ? "" : ` (${escapeHtml(row.tag)})`}</span>
        <span class="pay-detail">${escapeHtml(matchesWords(row.matches))}</span></span>
        ${balance(row.balancePence)}
      </a></li>`,
    )
    .join("");

  const body = `
    <h1>Payments</h1>
    <p>${escapeHtml(gameName)}</p>
    ${problemLine(params.problem)}
    <p class="pay-balance">${escapeHtml(owed === 0 ? "Nobody owes anything" : `${formatPence(owed)} owed`)}${
      credit === 0 ? "" : ` · ${escapeHtml(formatPence(credit))} in credit`
    }</p>
    <p>Matches since ${escapeHtml(params.sinceLocal)}. Only organisers can see this.</p>
    <ul class="pay-list">${list || `<li class="pay-row">Nobody has played yet.</li>`}</ul>

    <section class="pay-section">
      <h2>Cost per player</h2>
      <form method="post" action="${escapeHtml(paymentsPricePath(gameId))}">
        <div class="field">
          <label for="price">Pounds per match</label>
          <input id="price" name="price" type="text" inputmode="decimal" required value="${escapeHtml(params.priceValue ?? penceField(params.pricePence))}">
        </div>
        <p class="pay-detail">A new cost applies to matches that haven't kicked off yet. Set it to 0 to stop charging.</p>
        <div class="actions"><button class="button" type="submit">Save cost</button></div>
      </form>
      ${params.restartable ? `<p><a href="${escapeHtml(paymentsSetupPath(gameId))}">Change the start date or opening balances</a></p>` : ""}
    </section>

    <p class="back-link"><a href="${escapeHtml(gamePath(gameId))}">Back to the game</a></p>
  `;
  return layout({
    nav: params.nav,
    title: `Payments — ${gameName} — Make The Team`,
    body,
    pageStyles: [FORM_CSS, PAYMENTS_CSS],
  });
}

export interface PaymentsSetupPageParams {
  nav: PageNav;
  gameId: string;
  gameName: string;
  price: string;
  /** YYYY-MM-DD, as a date input holds it. */
  from: string;
  /** Today in the game's timezone, the latest day tracking can start. */
  latest: string;
  problem?: string;
  /** Present once there is a valid price and date to draw the list from. */
  preview?: {
    /** When the list was drawn up; see `setUpPayments`. */
    asOf: Date;
    rows: readonly { playerId: string; name: string; tag: string | null; matches: number; pence: number; value: string; invalid: boolean }[];
  };
}

/**
 * Starting to track payments (M70), in two steps on one page: the price and
 * the start date, then what everybody owes today. The first step is a GET that
 * writes nothing, so an organiser can try dates until the list looks right.
 */
export function renderPaymentsSetupPage(params: PaymentsSetupPageParams): string {
  const { gameId, gameName, preview } = params;

  const list =
    preview === undefined
      ? ""
      : `
    <section class="pay-section">
      <h2>What does everyone owe today?</h2>
      <p>Worked out from who played. Change any that are wrong: 0 for someone who has paid, or a minus for someone in credit, like -10.</p>
      <form method="post" action="${escapeHtml(paymentsSetupPath(gameId))}">
        <input type="hidden" name="price" value="${escapeHtml(params.price)}">
        <input type="hidden" name="from" value="${escapeHtml(params.from)}">
        <input type="hidden" name="asOf" value="${preview.asOf.getTime()}">
        <ul class="pay-list">${preview.rows
          .map((row) => {
            const id = escapeHtml(`owes.${row.playerId}`);
            return `<li class="pay-row">
          <label for="${id}"><span class="pay-name">${escapeHtml(row.name)}${row.tag === null ? "" : ` (${escapeHtml(row.tag)})`}</span>
          <span class="pay-detail">${escapeHtml(`${matchesWords(row.matches)}, ${formatPence(row.pence)}`)}</span></label>
          <input class="pay-input" id="${id}" name="${id}" type="text" autocomplete="off" value="${escapeHtml(row.value)}"${row.invalid ? ` aria-invalid="true"` : ""}>
        </li>`;
          })
          .join("")}</ul>
        <div class="actions"><button class="button primary" type="submit">Start tracking payments</button></div>
      </form>
    </section>`;

  const body = `
    <h1>Track payments</h1>
    ${problemLine(params.problem)}
    <div class="prose">
      <p>${escapeHtml(gameName)}</p>
      <p>Keep a balance for each player: what they owe for the matches they've played, less what they've paid you. Players aren't told and can't see it.</p>
    </div>
    <form method="get" action="${escapeHtml(paymentsSetupPath(gameId))}">
      <div class="field">
        <label for="price">Cost per player, in pounds per match</label>
        <input id="price" name="price" type="text" inputmode="decimal" required value="${escapeHtml(params.price)}">
      </div>
      <div class="field">
        <label for="from">Count matches from</label>
        <input id="from" name="from" type="date" required max="${escapeHtml(params.latest)}" value="${escapeHtml(params.from)}">
      </div>
      <p class="pay-detail">The day after you last collected is a good choice.</p>
      <div class="actions"><button class="button${preview === undefined ? " primary" : ""}" type="submit">${
        preview === undefined ? "Next" : "Update the list"
      }</button></div>
    </form>
    ${list}
    <p class="back-link"><a href="${escapeHtml(gamePath(gameId))}">Back to the game</a></p>
  `;
  return layout({
    nav: params.nav,
    title: `Track payments — ${gameName} — Make The Team`,
    body,
    pageStyles: [FORM_CSS, PAYMENTS_CSS],
  });
}

export interface PlayerPaymentsPageParams {
  nav: PageNav;
  gameId: string;
  gameName: string;
  timezone: string;
  playerId: string;
  playerName: string;
  tag: string | null;
  balancePence: number;
  lines: readonly LedgerLine[];
  /** One fresh id per form, so a form sent twice is recorded once. */
  entryIds: { settle: string; payment: string; writeOff: string; correction: string };
  problem?: string;
  /** What was typed into a refused form. */
  values?: { amount?: string; note?: string };
  /** Which form was refused; its disclosure stays open. */
  refused?: "payment" | "correction";
}

function signed(pence: number): string {
  if (pence === 0) return formatPence(0);
  return `${pence < 0 ? "−" : "+"}${formatPence(pence)}`;
}

/** One player's matches and money in one game (M70). Organiser only. */
export function renderPlayerPaymentsPage(params: PlayerPaymentsPageParams): string {
  const { gameId, playerId, timezone, balancePence, entryIds, values = {}, refused } = params;
  const action = (name: Parameters<typeof playerPaymentActionPath>[2]) =>
    escapeHtml(playerPaymentActionPath(gameId, playerId, name));
  const date = (at: Date) => formatLocalShortDate(at, timezone);
  const owes = balancePence < 0;
  const typed = (form: "payment" | "correction", field: "amount" | "note") =>
    escapeHtml(refused === form ? (values[field] ?? "") : "");

  const lines = params.lines
    .map((line) => {
      const detail = [
        date(line.at),
        line.matchAt === null ? null : `for the match on ${date(line.matchAt)}`,
        line.by === null ? null : `recorded by ${line.by}`,
        line.undone ? "undone" : null,
      ].filter((part) => part !== null);
      const amount = escapeHtml(signed(line.amountPence));
      const control =
        line.action === null
          ? ""
          : line.action.kind === "no-charge"
            ? `<form method="post" action="${action("no-charge")}"><input type="hidden" name="fixtureId" value="${escapeHtml(line.action.fixtureId)}"><button class="button compact" type="submit">No charge</button></form>`
            : `<form method="post" action="${action("reverse")}"><input type="hidden" name="entryId" value="${escapeHtml(line.action.entryId)}"><button class="button compact" type="submit">Undo</button></form>`;
      return `<li class="pay-row">
        <span><span class="pay-name">${escapeHtml(line.title)}</span>
        <span class="pay-detail">${escapeHtml(detail.join(" · "))}</span>
        ${line.note === null ? "" : `<span class="pay-detail">${escapeHtml(line.note)}</span>`}</span>
        <span class="pay-end"><span class="pay-amount">${line.undone ? `<s>${amount}</s>` : amount}</span>${control}</span>
      </li>`;
    })
    .join("");

  const quick = (form: { path: string; id: string; extra: string; label: string; primary: boolean }) => `
      <form method="post" action="${form.path}">
        <input type="hidden" name="entryId" value="${escapeHtml(form.id)}">
        <input type="hidden" name="amount" value="${escapeHtml(penceField(-balancePence))}">
        ${form.extra}
        <button class="button${form.primary ? " primary" : ""}" type="submit">${escapeHtml(form.label)}</button>
      </form>`;

  const body = `
    <h1>${escapeHtml(params.playerName)}${params.tag === null ? "" : ` (${escapeHtml(params.tag)})`}</h1>
    <p>Payments for ${escapeHtml(params.gameName)}</p>
    ${problemLine(params.problem)}
    <p class="pay-balance">${escapeHtml(balanceWords(balancePence))}</p>
    ${
      owes
        ? `<div class="actions">${quick({ path: action("payment"), id: entryIds.settle, extra: "", label: `Paid ${formatPence(balancePence)} in full`, primary: true })}</div>`
        : ""
    }

    <details${refused === "payment" ? " open" : ""}>
      <summary>Record ${owes ? "a different amount" : "a payment"}</summary>
      <form method="post" action="${action("payment")}">
        <input type="hidden" name="entryId" value="${escapeHtml(entryIds.payment)}">
        <div class="field">
          <label for="amount">Amount paid, in pounds</label>
          <input id="amount" name="amount" type="text" inputmode="decimal" required value="${typed("payment", "amount")}">
        </div>
        <div class="field">
          <label for="note">Note (optional)</label>
          <input id="note" name="note" type="text" maxlength="200" value="${typed("payment", "note")}">
        </div>
        <div class="actions"><button class="button" type="submit">Record payment</button></div>
      </form>
    </details>

    <details${refused === "correction" ? " open" : ""}>
      <summary>Write off or correct</summary>
      ${
        owes
          ? quick({ path: action("correction"), id: entryIds.writeOff, extra: `<input type="hidden" name="reason" value="write_off"><input type="hidden" name="effect" value="less">`, label: `Write off ${formatPence(balancePence)}`, primary: false })
          : ""
      }
      <form method="post" action="${action("correction")}">
        <input type="hidden" name="entryId" value="${escapeHtml(entryIds.correction)}">
        <input type="hidden" name="reason" value="other">
        <div class="field">
          <label for="effect">Correction</label>
          <span class="select"><select id="effect" name="effect"><option value="less">They owe less</option><option value="more">They owe more</option></select></span>
        </div>
        <div class="field">
          <label for="correction-amount">By how much, in pounds</label>
          <input id="correction-amount" name="amount" type="text" inputmode="decimal" required value="${typed("correction", "amount")}">
        </div>
        <div class="field">
          <label for="correction-note">Why (optional)</label>
          <input id="correction-note" name="note" type="text" maxlength="200" value="${typed("correction", "note")}">
        </div>
        <div class="actions"><button class="button" type="submit">Record correction</button></div>
      </form>
    </details>

    <section class="pay-section">
      <h2>History</h2>
      ${lines === "" ? "<p>No matches or payments yet.</p>" : `<ul class="pay-list">${lines}</ul>`}
    </section>

    <p class="back-link"><a href="${escapeHtml(paymentsPath(gameId))}">Back to payments</a></p>
  `;
  return layout({
    nav: params.nav,
    title: `${params.playerName} — Payments — Make The Team`,
    body,
    pageStyles: [FORM_CSS, PAYMENTS_CSS],
  });
}

export interface FixturePaymentsParams {
  pricePence: number;
  rows: readonly {
    playerId: string;
    name: string;
    state: { kind: "paid"; pence: number } | { kind: "no-charge" } | { kind: "covered" } | { kind: "owes" };
    /** Their balance across every match, this one included. */
    balancePence: number;
  }[];
}

/**
 * Who has paid for this match, on the organiser's fixture page from kickoff
 * (M70). Buttons only for people who owe: a regular in credit is covered, and
 * a button beside them invites charging them twice.
 */
export function renderFixturePayments(gameId: string, fixtureId: string, params: FixturePaymentsParams): string {
  const { pricePence, rows } = params;
  const button = (playerId: string, intent: string, label: string) =>
    `<form method="post" action="${escapeHtml(fixturePaymentsPath(gameId, fixtureId))}"><input type="hidden" name="playerId" value="${escapeHtml(playerId)}"><button class="button compact" name="intent" value="${intent}" type="submit">${escapeHtml(label)}</button></form>`;

  const items = rows
    .map((row) => {
      const words =
        row.state.kind === "paid"
          ? `Paid ${formatPence(row.state.pence)}`
          : row.state.kind === "no-charge"
            ? "No charge"
            : row.state.kind === "covered"
              ? "Covered"
              : null;
      // Only when it says more than the row already does.
      const elsewhere = words === null ? row.balancePence !== -pricePence : row.balancePence !== 0;
      return `<li class="pay-row">
        <a class="pay-row" href="${escapeHtml(playerPaymentsPath(gameId, row.playerId))}"><span><span class="pay-name">${escapeHtml(row.name)}</span>${
          elsewhere ? `<span class="pay-detail">${escapeHtml(balanceWords(row.balancePence))} overall</span>` : ""
        }</span></a>
        <span class="pay-end">${
          words === null
            ? button(row.playerId, "paid", `Paid ${formatPence(pricePence)}`) + button(row.playerId, "no-charge", "No charge")
            : `<span class="pay-amount">${escapeHtml(words)}</span>`
        }</span>
      </li>`;
    })
    .join("");

  return `<section id="payments" class="fixture-section" aria-labelledby="payments-heading">
      <h2 id="payments-heading">Payments</h2>
      <p>${escapeHtml(formatPence(pricePence))} each. <a href="${escapeHtml(paymentsPath(gameId))}">See everyone's balance</a></p>
      ${rows.length === 0 ? "<p>Nobody was in for this one.</p>" : `<ul class="pay-list">${items}</ul>`}
    </section>`;
}

/** Where a tap on the fixture page lands afterwards. */
export function fixturePaymentsAnchor(gameId: string, fixtureId: string): string {
  return `${fixturePath(gameId, fixtureId)}#payments`;
}
