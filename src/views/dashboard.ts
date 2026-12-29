import {
  ACCOUNT_PATH,
  DASHBOARD_PATH,
  DELETE_ACCOUNT_CANCEL_PATH,
  DELETE_ACCOUNT_PATH,
  NEW_GAME_PATH,
  ONBOARDING_DISMISS_PATH,
  PASSKEYS_PATH,
  gamePath,
  fixturePath,
} from "../auth/paths.js";
import type { FixtureView } from "../domain/fixture-view.js";
import { totalRecord, unrecordedIn, type PlayerRecord } from "../domain/record.js";
import type { ResponseStatus } from "../domain/response-status.js";
import type { ResponseIntent } from "../capacity/types.js";
import {
  answerStateOf,
  changeGuardFor,
  renderCancelledBanner,
  renderChangeGuard,
  renderFullWarning,
  renderResponseButtons,
  renderStatusLine,
  viewerHeadlineClosed,
  viewerHeadlineOpen,
  yourSideLine,
} from "./fixture.js";
import { renderFreshness } from "./freshness.js";
import { renderMuteControls, type MuteControlsOptions } from "./mute-controls.js";
import { escapeHtml, layout, type PageNav } from "./layout.js";
import { FRESHNESS_JS } from "./scripts.js";
import {
  DASHBOARD_STYLES_CSS,
  FIXTURE_STYLES_CSS,
  FRESHNESS_CSS,
  MUTE_CSS,
  RECORD_CSS,
  RESULT_CSS,
} from "./styles.js";

/**
 * One fixture as the dashboard shows it: the game, when and where, the derived
 * status, and the viewer's own response.
 *
 * **No other player appears here, by name or otherwise.** BR-25 authorises a
 * cross-fixture view of the viewer's *own* commitments; the squad list belongs
 * to the fixture page. A dashboard is exactly the page where a "while we're
 * here, show the roster" addition would creep in, so the type itself has
 * nowhere to put one — see `DashboardFixture` in `src/db/dashboard-queries.ts`,
 * which never selects another player's row in the first place.
 */
export interface DashboardRow {
  fixtureId: string;
  /**
   * The game this fixture belongs to. Here for one reason: the card's heading
   * links to that game's page, which is the only route a member who owns
   * nothing has into it — see `renderRow`.
   */
  gameId: string;
  gameName: string;
  venueName: string;
  /** Already formatted in the game's timezone by the caller (TR-5). */
  kicksOffAtLocal: string;
  view: FixtureView;
  myStatus: ResponseStatus;
  /**
   * How many are on the waitlist right now — `fixtures.waitlistCount`, read by
   * `listDashboardFixtures`/`findActionableFixture` alongside every other
   * column those queries already select. Needed for the identical reason
   * `FixturePageOptions.waitlistCount` is (M10 §3.4): a card that shows "0
   * spots left" above a live "I'm in" button owes the viewer the same warning
   * about what tapping it will do (M10 whole-branch review, Important 2).
   */
  waitlistCount: number;
  /**
   * The viewer owns this game. Decides where the card's date links: the owner
   * fixture page for an owner, the game page for a member — see `renderRow`.
   */
  owner: boolean;
  /**
   * What this game calls the side the viewer has been put on, or `null` when
   * there is nothing to tell them — `DashboardFixture.yourSide` in
   * `src/db/dashboard-queries.ts` decides which, through `publishedTeamsFor`.
   *
   * **Not a breach of the rule this interface opens with.** A player's own
   * assignment is not somebody else's data — the same reading
   * `publishedTeamsFor` states for BR-33 — and the type still has nowhere to
   * put another player's side, because it is one string about the viewer.
   */
  yourSide: string | null;
}

/** One game the viewer is a member of, as the "Your squads" list needs it (M20 B3). */
export interface SquadListEntry {
  id: string;
  name: string;
  owned: boolean;
  /** Non-null for an archived game (M41), which lists under its own heading. */
  archivedAt: Date | null;
}

/**
 * One played fixture waiting on the viewer's own result claim (M25 Task 13,
 * BR-37) — a link, never a form. `POST …/result` 404s anything that is not
 * a played fixture reached through the fixture page (Task 9), so this card
 * offers no way to file from here; it exists to get the viewer to the
 * fixture page, which does.
 */
export interface ResultsNeededRow {
  fixtureId: string;
  gameId: string;
  gameName: string;
  venueName: string;
  /** Already formatted in the game's timezone by the caller (TR-5). */
  kicksOffAtLocal: string;
}

/**
 * The newest played fixture the viewer was in, as the "Recently played" card
 * shows it (M27).
 *
 * A link and a result, never a form: the same reasoning `ResultsNeededRow`
 * gives — `POST …/result` 404s anything that did not come through the fixture
 * page — plus this card's fixture is usually one the viewer has already
 * answered, or one whose window has closed.
 */
export interface RecentlyPlayedRow {
  fixtureId: string;
  gameId: string;
  gameName: string;
  venueName: string;
  /** Already formatted in the game's timezone by the caller (TR-5). */
  kicksOffAtLocal: string;
  /** The side the viewer played on, past tense here — see `DashboardRow.yourSide`. */
  yourSide: string | null;
  /**
   * The result summary — "Reds won 3–2", "Draw" — set only once the fixture's
   * result window has locked, exactly as `AccountFixtureRow.resultWords` is
   * and for the same reason: a tally still inside its window is arguable, and
   * a bare line here would read as settled.
   */
  resultWords?: string;
}

/**
 * One game's line of the "Your record" table (M48).
 *
 * Deliberately four numbers and a name: no opponent, no team-mate, no
 * per-fixture list. The same rule `DashboardRow` states — this page is the
 * viewer's own commitments and nobody else's — and the same enforcement, a
 * type with nowhere to put a roster.
 */
export interface RecordRow extends PlayerRecord {
  gameId: string;
  gameName: string;
}

export interface DashboardPageOptions {
  /** The signed-in header (M16); see PageNav in layout.ts. */
  nav: PageNav;
  playerName: string;
  rows: readonly DashboardRow[];
  /** Every game this player is an active member of — `listMemberGames` (M20 B3). */
  squads: readonly SquadListEntry[];
  /** Played fixtures still waiting on the viewer's own result claim (M25 Task 13). */
  resultsNeeded: readonly ResultsNeededRow[];
  /** The newest played fixture not already in `resultsNeeded`, or null (M27). */
  recentlyPlayed: RecentlyPlayedRow | null;
  /** The viewer's playing record in every game they have played in (M48). */
  record: readonly RecordRow[];
  /**
   * The viewer's auto-decline switch (M58), for the first squad in `squads`
   * that is not archived — omitted when they are in none.
   *
   * The panel used to be reachable only from a squad page or an emailed
   * fixture link, so a player with nothing coming up had to remember that a
   * game page carried it. Going away for a fortnight is a thing you decide
   * before the invitation arrives, not after.
   */
  mute?: MuteControlsOptions;
  /** The one refusal `POST /app/games/:gameId/leave` can produce (M7a Task 4). */
  problem?: string;
  /**
   * The M65 change guard, read back from `POST /app`'s redirect
   * (`changeGuardQuery`). Asked on the one card it names, and only while
   * that card's answer still differs from the intent — see `renderRow`.
   */
  changeGuard?: { fixtureId: string; intent: ResponseIntent };
  /** Set when this player has an erasure pending — already formatted (M7b). */
  erasesAtLocal?: string;
  /**
   * Set instead of a plain pending banner when the date has arrived and the
   * erasure has not run (§6). `erasesAtLocal` is still the promised instant;
   * this says it is in the past and why.
   */
  erasureHeldUp?: {
    /** The games holding it up, live. Empty means "the sweep is simply due". */
    blockingGames: readonly { gameId: string; gameName: string }[];
    /** Execution has begun and stopped part-way — no cancel button. */
    started: boolean;
  };
  /**
   * Present only while the "Get set up" card should show at all (M19): within
   * the new-player window, not yet dismissed. The route decides that; this
   * type only says which hints remain. The install hint has no flag because
   * the server cannot know — CSS hides it inside the installed app.
   */
  onboarding?: OnboardingHints;
}

/** Which onboarding hints the viewer has not completed yet. */
export interface OnboardingHints {
  /** No passkey registered to this identity yet. */
  passkey: boolean;
  /**
   * This player has opened the installed app at least once
   * (`players.last_standalone_at`). Sharpens the passkey hint: inside an iOS
   * home-screen app the emailed link cannot sign the app in, so for them a
   * passkey is not "faster", it is the way back in.
   */
  installed: boolean;
  /** No push subscription on any device yet. */
  notifications: boolean;
}

/**
 * The two response buttons, posting to the dashboard itself.
 *
 * An ordinary form submit with a hidden fixture id — no JavaScript, no
 * per-fixture URL, and nothing in the form the server trusts: the handler
 * re-derives the viewer's entitlement to that fixture from the database before
 * it touches the capacity object.
 */
function renderActions(row: DashboardRow): string {
  return renderResponseButtons(
    DASHBOARD_PATH,
    row.myStatus,
    `<input type="hidden" name="fixtureId" value="${escapeHtml(row.fixtureId)}">`,
  );
}

/**
 * One fixture card. Its heading is a link to the game's own page.
 *
 * That link is not the only route in any more — "Your squads" below lists
 * every game the viewer is a member of — but it costs no extra query, because
 * the dashboard already loads every game the viewer has a fixture in. The same
 * "built but nobody can get to it" failure that `renderYourSquadsSection`
 * exists to prevent for `/g/new` had happened again for the member's own game
 * page; this is the fix for it.
 */
/**
 * Where the card's date links: straight to the fixture for an owner, to the
 * game page for a member.
 *
 * **Not an entitlement fork any more.** A member has been entitled to
 * `/g/:id/f/:fid` since M25 — this used to 404 them, and does not any more.
 * The fork survives because a dashboard row is always the game's current
 * *open* fixture (`listDashboardFixtures` joins through `responses`, and
 * BR-1/BR-2 mint a response row only once a fixture opens), and that is
 * exactly the fixture a member's own `/g/:id` already shows inline, alongside
 * what's coming up next — a list the dedicated fixture page does not carry.
 * Sending a member there instead would trade that list for a page whose main
 * addition, the result panel, has nothing to show until the fixture has been
 * played. An owner's `/g/:id` has no such inline view — it lists fixtures
 * rather than rendering one — so the organiser still needs the direct link
 * the heading's own game-page link cannot give them.
 */
function fixtureHref(row: DashboardRow): string {
  return row.owner ? fixturePath(row.gameId, row.fixtureId) : gamePath(row.gameId);
}

/**
 * A fixture that was called off before its kickoff (M71). No controls: there
 * is nothing left to answer. The date links to the fixture page for a member
 * too, because a cancelled fixture is not on `/g/:id` and the organiser's
 * reason is on its own page.
 */
function renderCancelledRow(row: DashboardRow): string {
  const headline = viewerHeadlineClosed({ status: row.myStatus }, "cancelled");
  return `
    <li class="fixture-card">
      <h2><a href="${escapeHtml(gamePath(row.gameId))}">${escapeHtml(row.gameName)}</a></h2>
      ${renderCancelledBanner(null)}
      <p class="kickoff"><a href="${escapeHtml(fixturePath(row.gameId, row.fixtureId))}">${escapeHtml(row.kicksOffAtLocal)}</a></p>
      <p class="venue">${escapeHtml(row.venueName)}</p>
      ${headline === "" ? "" : `<p>${escapeHtml(headline)}</p>`}
    </li>`;
}

function renderRow(row: DashboardRow, changeGuard: DashboardPageOptions["changeGuard"]): string {
  if (row.view.status === "cancelled") return renderCancelledRow(row);

  // Same sentences the fixture page uses for the same statuses — imported, not
  // restated, so a waitlisted player can never read as confirmed on one page
  // and not the other (BR-5).
  const headline = viewerHeadlineOpen({ status: row.myStatus, waitlistRank: null });
  const headlineClass = `viewer-headline${row.myStatus === "waitlisted" ? " warn" : ""}`;
  const guard = changeGuardFor(row.myStatus, changeGuard, row.fixtureId);
  // The card ends in the same answer block the response page opens with
  // (M20 B7), through the same exported state expression rather than a second
  // copy of it — the reason the headline itself is imported. `false` for
  // read-only because this row carries no read-only reason at all: the card's
  // controls are live whatever `row.view.status` says, exactly as they were
  // before this block existed.

  return `
    <li class="fixture-card">
      <h2><a href="${escapeHtml(gamePath(row.gameId))}">${escapeHtml(row.gameName)}</a></h2>
      <p class="kickoff"><a href="${escapeHtml(fixtureHref(row))}">${escapeHtml(row.kicksOffAtLocal)}</a></p>
      <p class="venue">${escapeHtml(row.venueName)}</p>
      ${row.yourSide === null ? "" : yourSideLine(row.yourSide, "future")}
      ${renderStatusLine(row.view, row.waitlistCount)}
      <section class="answer answer-${answerStateOf(row.myStatus, false)}">
        ${
          guard !== undefined
            ? renderChangeGuard({
                action: DASHBOARD_PATH,
                guard,
                keepHref: DASHBOARD_PATH,
                hidden: `<input type="hidden" name="fixtureId" value="${escapeHtml(row.fixtureId)}">`,
              })
            : `${headline ? `<p class="${headlineClass}">${escapeHtml(headline)}</p>` : ""}
        ${renderActions(row)}
        ${renderFullWarning(row.view, { status: row.myStatus }, row.waitlistCount)}`
        }
      </section>
    </li>`;
}

/**
 * "Your squads" — every game the viewer is an active member of, owned or not,
 * each linking to `/g/:id` — plus "Set up a game", which links to `/g/new`.
 *
 * Without the link, the whole of J1 is unreachable except by typing `/g/new`
 * directly — there is no other link into it anywhere in the app. Deliberately
 * no "Your squads" header at all when the list is empty: a heading over
 * nothing reads as a broken page, not an honest empty state, and the "Set up
 * a game" link already says everything a first-time owner needs.
 */
function renderYourSquadsSection(squads: readonly SquadListEntry[]): string {
  const link = `<p><a href="${NEW_GAME_PATH}">Set up a game</a></p>`;
  const live = squads.filter((g) => g.archivedAt === null);
  const archived = squads.filter((g) => g.archivedAt !== null);
  const items = (list: readonly SquadListEntry[]) =>
    list
      .map(
        (g) =>
          `<li><a href="${escapeHtml(gamePath(g.id))}">${escapeHtml(g.name)}</a>${
            g.owned ? `<span class="detail"> · you own this</span>` : ""
          }</li>`,
      )
      .join("");
  // Archived games (M41) sit folded under the live list: still reachable —
  // that is what archive means — but not in the way of the game the viewer
  // is actually going to this week. No live games and only archived ones is
  // still a real state, so the fold renders without the "Your squads" heading
  // rather than the heading over nothing that the empty case avoids.
  const fold =
    archived.length === 0
      ? ""
      : `
    <details class="archived-games">
      <summary>Archived ${archived.length === 1 ? "game" : "games"} (${archived.length})</summary>
      <ul class="owned-games">${items(archived)}</ul>
    </details>`;
  if (live.length === 0) return `${fold}${link}`;
  return `
    <h2>Your squads</h2>
    <ul class="owned-games">${items(live)}</ul>
    ${fold}
    ${link}`;
}

/**
 * The pending-erasure banner (BR-34, M7b).
 *
 * **Shown here, not only on `/app/delete`.** The request can be made by
 * anyone who signs in as this player, on any device — a shared computer, a
 * second browser, a session that outlives the one that started it — and the
 * only page that visits routinely enough to be noticed is this one. A pending
 * erasure visible solely on the page where it was requested is invisible to
 * whoever did *not* request it, which is exactly the person a two-day window
 * exists to warn.
 *
 * The cancel form posts straight from here rather than linking through
 * `/app/delete` first: stopping an erasure someone did not start is the
 * one-click case this banner exists for, and a detour through another page
 * buys nothing but a chance to give up partway.
 */
function renderErasureBanner(erasesAtLocal: string): string {
  return `
    <div class="nudge">
      <p>Your data is due to be erased on <strong>${escapeHtml(erasesAtLocal)}</strong>.</p>
      <form method="post" action="${DELETE_ACCOUNT_CANCEL_PATH}">
        <button type="submit" class="button">Keep my account</button>
      </form>
    </div>`;
}

/**
 * The banner's other half: the date has passed and the erasure has not run
 * (§6, added by the final review).
 *
 * The sole-organiser invariant is checked again at execution, and a player who
 * has become the last organiser of a game since requesting erasure stays
 * pending — possibly for weeks, because nothing but a handover clears it. The
 * banner above went on saying "due to be erased on <a date in the past>" for
 * the whole of that time, named nothing, and offered a cancel button as the
 * only thing to press. This one says what is actually true, names each game,
 * and links it: the handover is the way out, and the game page is where it is
 * done.
 *
 * `started` is the harder case — execution began and stopped part-way, so the
 * player is already out of some squads. The cancel button goes: cancelling
 * would leave them out of those squads with no erasure left to finish, and the
 * promotions their departure caused have already been emailed.
 */
function renderHeldUpErasureBanner(
  erasesAtLocal: string,
  blockingGames: readonly { gameId: string; gameName: string }[],
  started: boolean,
): string {
  const games = blockingGames
    .map(
      (game) =>
        `<li><a href="${escapeHtml(gamePath(game.gameId))}">${escapeHtml(game.gameName)}</a></li>`,
    )
    .join("");

  const why =
    blockingGames.length > 0
      ? `<p>Each of these games needs an organiser, and you're the only one it has — make somebody else an organiser and it will go ahead by itself:</p>
         <ul>${games}</ul>`
      : `<p>It runs on the hour, so it should happen shortly. You don't need to do anything.</p>`;

  const ending = started
    ? `<p>It has already begun, so it can't be stopped now — you've been taken out of some of your squads and those places have gone to whoever was waiting.</p>`
    : `<form method="post" action="${DELETE_ACCOUNT_CANCEL_PATH}">
         <button type="submit" class="button">Keep my account</button>
       </form>`;

  return `
    <div class="nudge">
      <p>Your data was due to be erased on <strong>${escapeHtml(erasesAtLocal)}</strong>, and it hasn't happened yet.</p>
      ${why}
      ${ending}
      <p><a href="${DELETE_ACCOUNT_PATH}">More about this</a></p>
    </div>`;
}

/**
 * The player dashboard (J7, BR-25): every upcoming fixture across every game
 * the viewer is an active member of, with the response they can change.
 *
 * Server-rendered, no `<script>`, no `type="password"` (TR-4, TR-15, TR-16).
 * This is the *only* renderer for this page: `POST` redirects back to `GET`
 * rather than rendering a second time, so there is no second copy of this
 * markup to keep in step (see `src/routes/dashboard.ts` for why the dashboard
 * redirects where `POST /r/:token` deliberately does not).
 *
 * The passkey link is a plain `<a>` to a page that *does* carry script. That
 * is the whole reason `/app/passkeys` is a separate page rather than a panel
 * here: this page — the one a player actually uses every week — stays
 * scriptless, and the enhancement is quarantined on the page that cannot
 * exist without it.
 */
/**
 * The "Get set up" card (M19). Every hint is a plain link to a flow that
 * already exists elsewhere — nothing here is the only way to reach anything,
 * which is what makes a Dismiss button safe. The install hint always renders
 * when the card does: whether this device already runs the installed app is a
 * fact only the client has, and \`.onboarding li.hint-install\` is hidden by a
 * display-mode media query rather than by script.
 */
function renderOnboardingCard(hints: OnboardingHints): string {
  return `
    <section class="onboarding">
      <h2>Get set up</h2>
      <ul>
        ${
          !hints.passkey
            ? ""
            : hints.installed
              ? `<li><a href="${PASSKEYS_PATH}">Add a passkey now</a> — you've installed the app, and an emailed link can't sign it in.</li>`
              : `<li><a href="${PASSKEYS_PATH}">Add a passkey to sign in faster</a></li>`
        }
        <li class="hint-install"><a href="${ACCOUNT_PATH}">Install the app on this device</a></li>
        ${hints.notifications ? `<li><a href="${ACCOUNT_PATH}">Turn on notifications</a></li>` : ""}
      </ul>
      <form method="post" action="${ONBOARDING_DISMISS_PATH}">
        <button class="button compact" type="submit">Dismiss</button>
      </form>
    </section>
  `;
}

/**
 * "Results needed" — every played fixture waiting on the viewer's own claim
 * (M25 Task 13). Plain links to the fixture page, never a form: filing
 * happens there, where `POST …/result` actually accepts it.
 *
 * No section at all when the list is empty, matching `renderYourSquadsSection`'s
 * own reasoning: a heading over nothing reads as a broken page, and there is
 * nothing here worth an empty state's sentence — the fixture list above
 * already says what is coming up.
 */
function renderResultsNeededSection(rows: readonly ResultsNeededRow[]): string {
  if (rows.length === 0) return "";
  const items = rows
    .map(
      (row) => `
      <li class="fixture-card">
        <h2><a href="${escapeHtml(gamePath(row.gameId))}">${escapeHtml(row.gameName)}</a></h2>
        <p class="kickoff"><a href="${escapeHtml(fixturePath(row.gameId, row.fixtureId))}">${escapeHtml(row.kicksOffAtLocal)}</a></p>
        <p class="venue">${escapeHtml(row.venueName)}</p>
      </li>`,
    )
    .join("");
  return `
    <h2>Results needed</h2>
    <ul class="fixture-list">${items}</ul>`;
}

/**
 * "Recently played" — the newest played fixture the viewer was in (M27),
 * below the fixtures they can still act on and below anything still waiting
 * on their own result claim.
 *
 * The dashboard was a to-do list and nothing else: the retire sweep moved a
 * finished fixture out of `listDashboardFixtures`'s scope, so "what did we
 * finish at on Thursday?" had no answer on the one page a player opens every
 * week. The route suppresses this card for a fixture already in "Results
 * needed", so nothing here has to dedupe.
 *
 * Nothing at all when there is none, matching `renderResultsNeededSection`
 * and `renderYourSquadsSection`: a heading over nothing reads as a broken
 * page.
 */
function renderRecentlyPlayedSection(row: RecentlyPlayedRow | null): string {
  if (row === null) return "";
  return `
    <h2>Recently played</h2>
    <ul class="fixture-list">
      <li class="fixture-card">
        <h2><a href="${escapeHtml(gamePath(row.gameId))}">${escapeHtml(row.gameName)}</a></h2>
        <p class="kickoff"><a href="${escapeHtml(fixturePath(row.gameId, row.fixtureId))}">${escapeHtml(row.kicksOffAtLocal)}</a></p>
        <p class="venue">${escapeHtml(row.venueName)}</p>
        ${row.yourSide === null ? "" : yourSideLine(row.yourSide, "past")}
        ${row.resultWords === undefined ? "" : `<p class="result-final">${escapeHtml(row.resultWords)}</p>`}
      </li>
    </ul>`;
}

/**
 * "Your record" — played, won, lost and drawn in every game the viewer has
 * ever played in, plus the total across them (M48).
 *
 * **`played` is an upper bound on `won + lost + drawn`, and the table says
 * so.** A fixture counts as played whenever the viewer was in for it; it
 * counts as won, lost or drawn only once a result has settled *and* the
 * organiser picked sides, because a result with no side to attribute it to
 * says nothing about how this player got on. Rather than let the row quietly
 * fail to add up, the difference gets its own column — but only when there is
 * one, so a squad that files every result sees four columns and no caption.
 *
 * No section at all when nothing has been played, matching
 * `renderResultsNeededSection` and `renderYourSquadsSection`: a heading over a
 * table of zeroes reads as a broken page rather than an honest empty state,
 * and a player with no history is told nothing by "Played 0".
 *
 * No total row for a single game, which would be that game's row printed
 * twice under a different label.
 *
 * The number columns are headed P/W/L/D/NR rather than the words. Spelled out,
 * the five headers set the column widths wide enough that a long game name had
 * only a few characters of the first column left and wrapped to four lines at
 * 390px. `<abbr title>` rather than a bare letter so the word is still there
 * for a screen reader and on hover; P/W/L/D needs no explaining on a table of
 * football results, and NR gets the caption below.
 */
function renderRecordSection(record: readonly RecordRow[]): string {
  if (record.length === 0) return "";

  const total = totalRecord(record);
  const unrecorded = unrecordedIn(total);
  // One decision for the whole table, not per row: a column that appeared for
  // some rows and not others is not a column.
  const showUnrecorded = unrecorded > 0;

  const counts = (row: PlayerRecord) => `
        <td class="count">${escapeHtml(String(row.played))}</td>
        <td class="count">${escapeHtml(String(row.won))}</td>
        <td class="count">${escapeHtml(String(row.lost))}</td>
        <td class="count">${escapeHtml(String(row.drawn))}</td>
        ${showUnrecorded ? `<td class="count">${escapeHtml(String(unrecordedIn(row)))}</td>` : ""}`;

  const rows = record
    .map(
      (row) => `
      <tr>
        <td class="record-game"><a href="${escapeHtml(gamePath(row.gameId))}">${escapeHtml(row.gameName)}</a></td>
        ${counts(row)}
      </tr>`,
    )
    .join("");

  const totalRow =
    record.length < 2
      ? ""
      : `
    <tfoot>
      <tr>
        <th scope="row" class="record-game">All games</th>
        ${counts(total)}
      </tr>
    </tfoot>`;

  const note = showUnrecorded
    ? `<p class="record-note">NR counts the games you played where nobody agreed a result, or where sides were never picked — so there is no won, lost or drawn to record.</p>`
    : "";

  return `
    <h2>Your record</h2>
    <div class="record-scroll">
      <table class="record">
        <thead>
          <tr>
            <th scope="col" class="record-game">Game</th>
            <th scope="col" class="count"><abbr title="Played">P</abbr></th>
            <th scope="col" class="count"><abbr title="Won">W</abbr></th>
            <th scope="col" class="count"><abbr title="Lost">L</abbr></th>
            <th scope="col" class="count"><abbr title="Drawn">D</abbr></th>
            ${showUnrecorded ? `<th scope="col" class="count"><abbr title="No result">NR</abbr></th>` : ""}
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        ${totalRow}
      </table>
    </div>
    ${note}`;
}

export function renderDashboardPage({
  nav,
  playerName,
  rows,
  squads,
  resultsNeeded,
  recentlyPlayed,
  record,
  mute,
  problem,
  erasesAtLocal,
  erasureHeldUp,
  onboarding,
  changeGuard,
}: DashboardPageOptions): string {
  const problemNotice = problem === undefined ? "" : `<p class="nudge">${escapeHtml(problem)}</p>`;
  const erasureBanner =
    erasesAtLocal === undefined
      ? ""
      : erasureHeldUp === undefined
        ? renderErasureBanner(erasesAtLocal)
        : renderHeldUpErasureBanner(
            erasesAtLocal,
            erasureHeldUp.blockingGames,
            erasureHeldUp.started,
          );
  const body = `
    <h1>Your games</h1>
    <p>Signed in as ${escapeHtml(playerName)}.</p>
    ${problemNotice}
    ${erasureBanner}
    ${onboarding === undefined ? "" : renderOnboardingCard(onboarding)}
    ${
      rows.length === 0
        ? `<p class="read-only">You've nothing coming up. When your next game opens for responses, it'll show up here.</p>`
        : `<ul class="fixture-list">${rows.map((row) => renderRow(row, changeGuard)).join("")}</ul>`
    }
    ${mute === undefined ? "" : renderMuteControls(mute)}
    ${renderResultsNeededSection(resultsNeeded)}
    ${renderRecentlyPlayedSection(recentlyPlayed)}
    ${renderYourSquadsSection(squads)}
    ${renderRecordSection(record)}
    ${renderFreshness(DASHBOARD_PATH)}
  `;

  return layout({
    nav,
    title: "Your games — Make The Team",
    body,
    // RESULT_CSS for the one rule "Recently played" needs, `.result-final`
    // (M27) — the account page pulls it in for the same class on the same
    // kind of row. Namespaced `.result-*` and colliding with nothing, so its
    // position in this array is not load-bearing.
    pageStyles: [
      FIXTURE_STYLES_CSS,
      DASHBOARD_STYLES_CSS,
      RESULT_CSS,
      RECORD_CSS,
      FRESHNESS_CSS,
      // Unconditional, though the panel above is not: a page whose stylesheet
      // depended on the viewer's membership would be a different page for
      // every reader, and `PAGE_STYLE_BLOCKS` hashes what is actually sent.
      // Last for the same reason the fixture pages put it last — nothing here
      // declares a `.mute*` selector, so it collides with nothing.
      MUTE_CSS,
    ],
    pageScripts: [FRESHNESS_JS],
  });
}
