import { answerOf } from "../domain/recent-answer.js";
import type { ResponseIntent } from "../capacity/types.js";
import type { SquadMember } from "../db/queries.js";
import { displayName } from "../domain/display-name.js";
import type { ResponseStatus } from "../domain/response-status.js";
import type { FixtureView } from "../domain/fixture-view.js";
import type { Lifecycle } from "../domain/lifecycle.js";
import type { PublishedTeams } from "../domain/teams.js";
import { renderFreshness } from "./freshness.js";
import { renderMuteControls, type MuteControlsOptions } from "./mute-controls.js";
import { renderPushOffer } from "./install.js";
import { SIGN_IN_PATH } from "../auth/paths.js";
import { escapeHtml, icon, layout, type PageNav } from "./layout.js";
import { FRESHNESS_JS, PUSH_SUBSCRIBE_JS } from "./scripts.js";
import { ordinal } from "./squad-row.js";
import { renderTeamSides } from "./team-picker.js";
import { FIXTURE_STYLES_CSS, FRESHNESS_CSS, MUTE_CSS, PUSH_STYLES_CSS, SQUAD_STYLES_CSS, TEAM_PICKER_CSS } from "./styles.js";

/**
 * Why this page is read-only, if it is.
 *
 * `played`/`cancelled` describe the fixture: it is finished, for everyone.
 * `not-eligible` describes the viewer alone — a token that verifies
 * cryptographically fine, for a player who is no longer on the squad (most
 * likely removed after their link was sent). The fixture itself may still be
 * wide open; only this viewer's ability to act on it is closed. Keeping this
 * distinct from `played`/`cancelled` is what stops a removed player being
 * told a truthful "confirmed" status right above an unrelated "cancelled"
 * notice, and is why it needs its own headline/notice text below.
 *
 * `not-open` is a `scheduled` fixture: responses are not open yet (BR-1), so
 * there is nothing this viewer — or anyone — can do here regardless of
 * eligibility. In practice a token should only ever exist for a fixture that
 * has already opened, so this is expected to be unreachable; it exists so a
 * stray or hand-crafted request against a not-yet-open fixture still gets an
 * honest explanation instead of a silently-ignored tap.
 */
export type ReadOnlyReason = "played" | "cancelled" | "not-eligible" | "not-open";

export interface FixturePageOptions {
  gameName: string;
  venueName: string;
  /** Already formatted for display in the game's timezone by the caller. */
  kicksOffAtLocal: string;
  view: FixtureView;
  /** `null` when the organiser has kept the squad private from players (BR-33). */
  squad: readonly SquadMember[] | null;
  /**
   * How many are in, independent of whether `squad` names them. Needed
   * because when `squad` is `null` that count is no longer implied by a
   * list's length.
   */
  inCount: number;
  /**
   * How many are on the waitlist right now, so the page can say what place a
   * yes would take (M10 §3.4). Beside `inCount` and for the same reason: a
   * count the page must be able to state whether or not the squad's names are
   * visible to this viewer (BR-33).
   *
   * Required. An optional field here would let a new caller drop the warning
   * from a full fixture with nothing failing — which is the exact misreading
   * ("0 spots left" as "you can't come") this exists to prevent.
   */
  waitlistCount: number;
  /** The player this page is being rendered for, identified by their token. */
  viewer: {
    playerId: string;
    status: ResponseStatus;
    waitlistRank?: number | null;
    /**
     * True when this viewer is waiting on the *invite order* rather than on a
     * full fixture (BR-40a) — see `inviteGateApplies`, which decides it.
     *
     * It changes what they are told and nothing else. A rank is suppressed
     * with it: "third in line" is a claim about a queue for a full fixture,
     * and saying it to somebody looking at four empty slots is simply untrue.
     */
    heldByInviteOrder?: boolean;
    /** When their invite group is asked, from `inviteDuePhrase` (M69). */
    inviteDue?: string | null;
  };
  /** Echoed into the form action so the POST carries the same token. */
  token: string;
  /**
   * The player's auto-decline switch for this squad (M28), or `undefined`
   * when the reader is not on this squad — the one `readOnlyReason` under
   * which offering to silence a squad they are not in would be nonsense.
   * Below the squad list, where the same panel sits on the signed-in fixture
   * page, so the two pages read the same way.
   */
  mute?: MuteControlsOptions;
  /**
   * From `?intent=`. No longer affects rendering. It was the button's only
   * source of emphasis until `renderResponseButtons` took that job over from
   * `viewer.status` instead (M10 §3.1) — `intent` exists on exactly one
   * render, the one right after a submit, so a player opening their link days
   * later saw two identical buttons. Left on this type because the route
   * still parses it from the querystring and other tests reference it.
   */
  intent: ResponseIntent | null;
  /**
   * From `publishedTeamsFor` — `null` whenever this fixture's teams have not
   * been published, which is the whole of the "a saved pick is invisible"
   * rule as far as this page is concerned (BR-35). Required, and `null` is the
   * way to say "nothing to show": every caller of this page has a fixture in
   * hand and so can answer the question, and an optional field would let a new
   * one silently omit a published pick from a player's page.
   */
  teams: PublishedTeams | null;
  /** Set when there is nothing this viewer can do here: render read-only, no buttons. */
  readOnlyReason?: ReadOnlyReason;
  /** `fixtures.cancellation_reason`, shown in the banner on a cancelled fixture (M71). */
  cancellationReason?: string | null;
  /**
   * The signed-in header when a session is on the request, `undefined` when
   * none is (M63). Required rather than optional so a caller cannot forget to
   * ask: an absent header renders the sign-in offer instead, and a page that
   * offered sign-in to a signed-in reader would look broken.
   */
  nav: PageNav | undefined;
  /**
   * The one-time push offer (M14 Task 12, spec §11) — present only when the
   * caller has already decided to show it and stamped
   * `players.push_offered_at` on this same request. `src/routes/respond.ts`'s
   * `POST /r/:token` handler is the only place that ever sets this: it is
   * gated on the response just recorded being `"in"` and on
   * `push_offered_at` having been null a moment ago, both re-checked there
   * because this view has no database access of its own to check them with.
   *
   * **Rendered with `renderPushOffer`, never `renderPushSection`.**
   * `renderPushOffer`'s own type (`PushOfferOptions` in
   * `src/views/install.ts`) has no `devices` field at all — the whole of the
   * invariant `PUSH_UNSUBSCRIBE_PATH` depends on (`src/auth/paths.ts`): this
   * is a token-authenticated page, and an endpoint disclosed here would let
   * a forwarded token silently switch off a device it never registered. Do
   * not switch this call site to `renderPushSection`, and do not add a
   * `devices` field anywhere reachable from this type (M14 Task 12 review,
   * Finding 5 — the split exists specifically so this cannot compile). The
   * token `renderPushOffer` puts on the button is `options.token` — the same
   * one already authenticating this whole page — rather than a second copy
   * carried on this field.
   */
  pushOffer?: { vapidPublicKey: string };
  /**
   * The capacity object answered `confirm-change` (M65): the intent posted
   * would reverse an answer this player gave seconds ago, and nothing was
   * written. The answer block asks instead of showing the buttons. Only
   * `POST /r/:token` sets it, from the object's own outcome.
   */
  changeGuard?: ChangeGuard;
}

/** What the change guard needs to ask its question. See `renderChangeGuard`. */
export interface ChangeGuard {
  /** What the row says now — the answer the player is about to reverse. */
  currentStatus: "in" | "out" | "waitlisted";
  /** What they just posted. */
  intent: ResponseIntent;
}

const STATUS_LABEL: Record<FixtureView["status"], string> = {
  scheduled: "Not open yet",
  open: "Open for responses",
  short: "Needs more players",
  confirmed: "Confirmed — the game is on",
  cancelled: "Cancelled",
  played: "Played",
};

/**
 * The notice at the top of every page about a fixture that has been called
 * off (M71), with the organiser's reason when they gave one. It replaces the
 * status badge there: the pill alone was easy to scroll past, and somebody
 * who misses it turns up to an empty pitch.
 *
 * A reason of nothing but whitespace is treated as none, as the email does.
 */
export function renderCancelledBanner(reason: string | null): string {
  const given = reason?.trim() ?? "";
  return `<div class="cancelled-banner">
      <p class="cancelled-title">This game is cancelled</p>
      ${given === "" ? "" : `<p class="cancelled-reason">${escapeHtml(given)}</p>`}
    </div>`;
}

/**
 * A fixture's state in a list of fixtures: the red badge when it is off, so
 * it stands out from the rows that are still on, and plain words otherwise.
 */
export function renderListStatus(lifecycle: Lifecycle, suffix = ""): string {
  const words = fixtureStatusWords(lifecycle);
  return lifecycle === "cancelled"
    ? `<span class="status-badge status-cancelled">${escapeHtml(words)}</span>`
    : `<span class="detail">${escapeHtml(words + suffix)}</span>`;
}

/**
 * What a stored lifecycle is called when it is not one this build knows.
 *
 * Deliberately not `STATUS_LABEL.scheduled`, the obvious fallback: "Not open
 * yet" is a specific claim about a real fixture, and asserting it about one
 * whose state could not be read is a confident lie where an admission costs
 * nothing. Neither wording lets an organiser act, but only one misleads them.
 */
const UNKNOWN_STATUS_WORDS = "Status unknown";

/**
 * The words for a fixture's *stored* lifecycle, for the pages that list
 * fixtures rather than render one (the organiser's game page; the member's,
 * which has the same defect).
 *
 * Exported so those pages read this table instead of keeping a second copy of
 * it. Two copies is how one page starts calling a fixture "open" while
 * another calls it "Open for responses" — and a page with no mapping at all
 * prints the stored enum value at whoever is reading it.
 *
 * `Lifecycle` is a subset of `FixtureView["status"]`, so it indexes the same
 * record directly; the derived `short`/`confirmed` judgements are simply not
 * reachable from a stored value.
 *
 * Total on purpose, despite the parameter type saying it cannot need to be.
 * `Lifecycle` comes from `text("lifecycle", { enum: LIFECYCLES })`, and
 * Drizzle's `enum` is a type-level assertion only — the migration that
 * created the column writes a bare `text ... NOT NULL DEFAULT 'scheduled'`
 * with no CHECK constraint, so the row can hold a value outside the union: a
 * legacy row, a hand-applied fix, or a newer deploy writing a lifecycle this
 * build has never heard of partway through a rollout. The type is a claim
 * about the schema, not a guarantee about the rows.
 *
 * Without the fallback that case is worse than the raw token this function
 * replaced. An unmapped key is `undefined`, which is invisible here —
 * indexing a Record with a union key is only `| undefined` under
 * `noUncheckedIndexedAccess`, and the declared `string` return absorbs it —
 * and every caller hands the result to `escapeHtml`, which calls `.replace`
 * on it and throws. The organiser's home page 500s instead of printing an
 * ugly word.
 */
export function fixtureStatusWords(lifecycle: Lifecycle): string {
  return STATUS_LABEL[lifecycle] ?? UNKNOWN_STATUS_WORDS;
}

function viewerHeadline(
  viewer: FixturePageOptions["viewer"],
  readOnlyReason: ReadOnlyReason | undefined,
): string {
  if (readOnlyReason === "not-eligible" || readOnlyReason === "not-open") {
    // No headline about the viewer's own response status makes sense here —
    // for `not-eligible` they have none that means anything any more; for
    // `not-open` nobody has one yet. The read-only notice below already says
    // why. Never fall through to a question ("Can you make it?") or a
    // past-tense claim ("You were in") that isn't true of this viewer.
    return "";
  }
  return readOnlyReason ? viewerHeadlineClosed(viewer, readOnlyReason) : viewerHeadlineOpen(viewer);
}

/**
 * The headline while the fixture can still be responded to.
 *
 * Exported because the dashboard says the same sentences about the same
 * statuses (J7, BR-25) and a second set of wordings would be two places for
 * "You're in." and "You're on the waitlist." to drift apart — and BR-5's whole
 * point is that a waitlisted player must never read as confirmed. A caller
 * with no waitlist rank to hand (the dashboard: see `DashboardFixture` for why
 * it deliberately has none) passes `waitlistRank: null` and gets the
 * unnumbered wording.
 *
 * Takes only the two fields it reads, not the whole `FixturePageOptions`
 * `viewer` shape — so a caller with no `playerId` to hand (the dashboard,
 * which never has another player's id and has no reason to echo the
 * viewer's own) has nothing to fabricate a dummy value for.
 */
export function viewerHeadlineOpen(
  viewer: Pick<FixturePageOptions["viewer"], "status" | "waitlistRank" | "heldByInviteOrder" | "inviteDue">,
): string {
  switch (viewer.status) {
    case "in":
      return "You're in.";
    case "waitlisted": {
      // BR-40a first, because the two waits have different causes and only one
      // of them is about a queue. A caller that cannot tell them apart (the
      // dashboard) leaves the flag off and gets the unnumbered wording, which
      // is true of both.
      if (viewer.heldByInviteOrder === true) {
        const due = viewer.inviteDue ?? null;
        return due === null ? "You're in line for when your group is asked." : `You're in line — your group is ${due}.`;
      }
      const rank = viewer.waitlistRank ?? null;
      return rank === null
        ? "You're on the waitlist."
        : `You're on the waitlist — ${ordinal(rank)} in line.`;
    }
    case "out":
      return "You said you can't make it.";
    case "pending":
      return "Can you make it?";
    case "withdrawn":
      // Not expected to reach the page for a withdrawn viewer, but a plain
      // fallback is safer than throwing on a display path.
      return "You're no longer in this squad.";
    // Total against the same schema shape as the lifecycle lookups above:
    // `responses.status` is a bare `text NOT NULL DEFAULT 'pending'` with no
    // CHECK constraint, so a row can hold a status this build cannot read.
    // `src/views/dashboard.ts` passes the result straight to `escapeHtml`
    // without the guard this page's own call site has, so without this the
    // dashboard — the page every signed-in player lands on — 500s.
    //
    // Silence, and deliberately not "Status unknown". This is a headline about
    // *you*: every sentence it can return is a claim about what the reader
    // themselves answered, and there is no true one to make when the answer
    // cannot be read. `viewerHeadlineClosed` below already returns "" on
    // `pending` for that reason, and both call sites skip the element entirely
    // when the headline is empty.
    default:
      return "";
  }
}

/**
 * The headline once the fixture is played or cancelled.
 *
 * Never a question — asking "Can you make it?" about a game that has already
 * happened or been called off is exactly the contradiction a confused,
 * never-responded player must not see. `pending` gets no headline at all: the
 * read-only notice already explains why responses are closed, and there is
 * nothing this player's own (non-)response adds. Every other status is put in
 * the past tense so it reads correctly next to that notice.
 */
export function viewerHeadlineClosed(
  viewer: Pick<FixturePageOptions["viewer"], "status">,
  reason: "played" | "cancelled",
): string {
  const cancelledSuffix = reason === "cancelled" ? " before it was cancelled" : "";
  switch (viewer.status) {
    case "in":
      return `You were in${cancelledSuffix}.`;
    case "waitlisted":
      return `You were on the waitlist${cancelledSuffix}.`;
    case "out":
      return "You said you couldn't make it.";
    case "pending":
      return "";
    case "withdrawn":
      return "You're no longer in this squad.";
    // Same fallback, same reason as `viewerHeadlineOpen` above. Reached only
    // through `viewerHeadline`, whose one call site guards on the empty
    // string — but a fallback that exists only because one caller happens to
    // check is exactly how the missing one above stayed invisible.
    default:
      return "";
  }
}

/** The four groups a player-facing squad is read in, in this order. */
const SQUAD_GROUPS: readonly { status: ResponseStatus; label: string }[] = [
  { status: "in", label: "In" },
  { status: "waitlisted", label: "Waiting" },
  { status: "out", label: "Out" },
  { status: "pending", label: "No reply" },
];

/**
 * The squad, grouped by answer, as chips (M10 §3.5).
 *
 * Fourteen identical rows made "are my mates in?" a question you had to read
 * every line to answer, and left the waitlist order implied only by position.
 * Grouping answers the first; the rank inside a waiting chip answers the
 * second out loud.
 *
 * A group with nobody in it renders nothing at all — a heading over an empty
 * list reads as a broken page rather than an honest empty state, which is the
 * same rule `renderYourSquadsSection` follows on the dashboard.
 *
 * BR-27's attribution moves to a sentence beneath its group rather than onto
 * the chip, which could not carry it without becoming a row again. It is kept
 * because no email tells a player that somebody answered for them, so this is
 * the only place they can ever find out.
 *
 * `viewerPlayerId` is nullable so a future caller with no viewer identity to
 * hand has nothing to fabricate — every current caller has one, but the type
 * does not assume that stays true. When it matches a member, that member's
 * chip gets `chip-you` (M10 §3.5: "the viewer's own chip filled in the
 * group's colour so they can see themselves counted") — a colour cue, not a
 * text change: the chip keeps the player's real name (`displayName`, never
 * "You") because `squadRow`/`squadChip` locators in the browser suite find
 * the viewer's own chip by that name on their own response page.
 */
function renderSquadList(squad: readonly SquadMember[], viewerPlayerId: string | null): string {
  if (squad.length === 0) return `<p class="muted">No players yet.</p>`;

  const groups = SQUAD_GROUPS.map(({ status, label }) => {
    const members = squad.filter((member) => member.status === status);
    if (members.length === 0) return "";

    const chips = members
      .map((member) => {
        // `displayName`, never `member.name` (BR-34) — an erased player stays
        // in a played fixture's squad, which is what keeps its numbers honest.
        const name = displayName(member.name, member.erasedAt);
        const guest = member.isGuest ? " (guest)" : "";
        const rank = status === "waitlisted" && member.waitlistRank !== null ? ` · ${ordinal(member.waitlistRank)}` : "";
        const isYou = viewerPlayerId !== null && member.playerId === viewerPlayerId;
        return `<li class="chip chip-${status}${isYou ? " chip-you" : ""}">${escapeHtml(`${name}${guest}${rank}`)}</li>`;
      })
      .join("");

    return `<div class="squad-group">
        <p class="group-head"><span class="group-label">${label}</span> <span class="group-count">${members.length}</span></p>
        <ul class="chips">${chips}</ul>
        ${renderGroupAttribution(members)}
      </div>`;
  }).join("");

  return `<div class="squad">${groups}</div>`;
}

/**
 * BR-27's attribution for a whole group, in one sentence.
 *
 * `attribution` in `src/views/squad-row.ts` renders it per row and is still
 * what the organiser's page uses. This says the same thing about a set, so a
 * group of chips can carry it without every chip growing a second line.
 *
 * A group can contain members set by different organisers, and mixed
 * statuses cannot occur inside one group (the group *is* a status), so
 * `verb` is safe to take from the first member.
 */
function renderGroupAttribution(members: readonly SquadMember[]): string {
  const set = members.filter((member) => member.source === "owner" && member.setBy !== null);
  if (set.length === 0) return "";

  const verb = set[0]!.status === "out" ? "marked out" : "marked in";
  // §4: never `setBy.name` directly — an organiser who has since erased
  // themselves leaves this line behind on every response they set.
  const by = [...new Set(set.map((member) => displayName(member.setBy!.name, member.setBy!.erasedAt)))];
  const names = set.map((member) => displayName(member.name, member.erasedAt));
  return `<p class="set-by">${escapeHtml(`${listSentence(names)} ${names.length === 1 ? "was" : "were"} ${verb} by ${listSentence(by)}.`)}</p>`;
}

/** "a", "a and b", "a, b and c" — the Oxford comma deliberately omitted. */
function listSentence(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * The squad, or a count when the organiser has kept it private (BR-33).
 *
 * The count stays deliberately. "Are there enough players this week?" is the
 * question the whole product exists to answer, and hiding names is not a
 * reason to stop answering it.
 *
 * Exported so the dashboard (task 4) can render the same sentence for the
 * same setting rather than retyping it — two copies of this wording is how
 * they drift apart.
 *
 * `viewerPlayerId` is threaded straight through to `renderSquadList` to
 * highlight the viewer's own chip; nullable for the same reason it is there —
 * a future caller with no viewer to hand passes `null` rather than a made-up
 * id.
 */
export function renderSquadSection(
  squad: readonly SquadMember[] | null,
  inCount: number,
  viewerPlayerId: string | null,
): string {
  if (squad === null) {
    return `<p class="muted">Who's playing isn't shown for this game. ${inCount} in so far.</p>`;
  }
  return renderSquadList(squad, viewerPlayerId);
}

/**
 * "You're on Reds." — the one sentence the N-9 email leads with, in one place.
 *
 * Exported because the dashboard's cards say it too (M56), and it is worded
 * identically there on purpose: a player holding the email, glancing at their
 * dashboard and opening the fixture page must never have to work out whether
 * three surfaces agree. Imported rather than retyped for the reason
 * `viewerHeadlineOpen` is — two copies of a sentence is how they drift apart.
 *
 * The caller resolves the side's *name*; a side this build cannot name never
 * reaches here (see `src/domain/teams.ts` and `DashboardFixture.yourSide`).
 */
export function yourSideLine(sideName: string, tense: "future" | "past"): string {
  return tense === "past"
    ? `<p class="your-side">You were on ${escapeHtml(sideName)}.</p>`
    : `<p class="your-side">You're on ${escapeHtml(sideName)}.</p>`;
}

/**
 * The published teams, as a player sees them (BR-35 §5).
 *
 * Nothing at all unless `teams` is non-null — `publishedTeamsFor`
 * (`src/domain/teams.ts`) has already applied the only gate there is,
 * `teams_published_at`, and no page re-decides it. A saved-but-unpublished
 * pick is invisible here for the same reason it sends no email: an organiser
 * must be able to try an arrangement without announcing one.
 *
 * The two halves, in the order the N-9 email states them:
 *
 *  1. **Your own side, first and plainly** — the same "You're on X." sentence
 *     the email leads with, deliberately worded identically, because a player
 *     holding the email and looking at this page must not have to work out
 *     whether the two agree.
 *  2. **The line-ups, if this game shows players to each other.** `squad` is
 *     whatever `squadForViewer` handed the page — the same list the squad
 *     section above renders, so there is no second visibility rule here and
 *     nothing this section can leak that the section above would not. `null`
 *     means hidden, and hidden renders *nothing*, never an empty line-up,
 *     which would read as "nobody else is playing".
 *
 * Only players who are both `in` and placed are listed: a dropout keeps their
 * `team` on purpose (see `src/domain/teams.ts`), and naming them under a side
 * would claim they are playing.
 *
 * A viewer who is `in` with no side yet — promoted off the waitlist after the
 * announcement — gets a sentence of their own instead. Without it they read a
 * Teams heading and both line-ups with nothing anywhere about themselves,
 * which is the one thing Definition of Done #5 says must not happen. That
 * sentence exists only in the `future` tense (below) — once the fixture is
 * played, "hasn't been picked yet" is not a warning any more, it is simply
 * false.
 *
 * Returns "" when there is neither an own side nor a visible line-up — a
 * pending player in a game that hides its squad, and equally a published pick
 * whose squad has since emptied. A bare "Teams" heading over nothing (or over
 * "Nobody." twice) tells them a pick exists without telling them anything
 * about it, which is worse than silence. `renderTeamsReadOnly` drops out on
 * the same emptiness for the same reason.
 *
 * `tense` defaults to `future` so every caller before M25's player fixture
 * page keeps its wording and its behaviour unchanged. `past` is for a fixture
 * that has already been played (M25): the own-side line reads "You were on X."
 * and the awaiting-side sentence is dropped rather than reworded, because
 * there is no tense in which "your side hasn't been picked yet" is true of a
 * finished game.
 */
export function renderPublishedTeamsSection(
  teams: PublishedTeams | null,
  squad: readonly SquadMember[] | null,
  tense: "future" | "past" = "future",
): string {
  if (teams === null) return "";

  // The side is a stored value too, and `responses.team` is a bare `text`
  // column with no CHECK constraint (`migrations/0010_ambiguous_pyro.sql`) —
  // the same shape as `lifecycle` and `status`, so `names[yourSide]` can be
  // `undefined` and `escapeHtml` would throw on it. Read the name first and
  // branch on whether there is one: a side this build cannot name is one it
  // cannot announce, so it says nothing rather than 500ing the page. Not
  // "Your side hasn't been picked yet" either — a side *was* picked, and
  // telling this player it was not would be a confident falsehood where
  // silence costs nothing.
  const yourSideName = teams.yourSide === null ? null : (teams.names[teams.yourSide] ?? null);
  const yourSide =
    yourSideName !== null
      ? yourSideLine(yourSideName, tense)
      : tense === "future" && teams.awaitingSide
        ? `<p class="your-side">Your side hasn't been picked yet.</p>`
        : "";
  const placed = squad === null ? [] : squad.filter((member) => member.status === "in" && member.team !== null);
  const sides = placed.length === 0 ? "" : renderTeamSides(teams.names, placed);

  if (yourSide === "" && sides === "") return "";
  return `<h2>Teams</h2>${yourSide}${sides}`;
}

function renderNudge(view: FixtureView): string {
  if (!view.flags.includes("uneven")) return "";
  return `<p class="nudge">The squad has an odd number of players in — one more would even it up.</p>`;
}

/**
 * BR-8's required visibility, on the page a player actually reads. An owner
 * has deliberately gone past `max_players`, and a player looking at a squad
 * longer than the game's own limit deserves to be told why rather than left
 * to count.
 */
function renderOverCapacity(view: FixtureView): string {
  if (!view.flags.includes("over_capacity")) return "";
  return `<p class="nudge">There are more players in than there are places — the organiser has added someone over the limit.</p>`;
}

/**
 * The status badge and the headcount bar, from `fixtureView` plus the one
 * count it cannot derive.
 *
 * Exported for the dashboard, the owner's fixture page and the player's game
 * page, which show the same derived status for the same fixture — one
 * renderer, so `short`/`confirmed`/`full` can only ever be worded and
 * coloured one way across the product (BR-12).
 *
 * The bar replaces "N spots left" (M12 §3.1), whose failure case was "0 spots
 * left" sitting above two live response buttons: it reads as a closed door,
 * when the truthful answer is that a yes joins the waitlist. A proportion has
 * no such zero. The numbers stay in `.spots` beneath the bar so nothing is
 * lost when the CSS does not load.
 *
 * `waitlistCount` is a parameter rather than a `FixtureView` field because
 * the view is derived from capacity facts alone and does not know it.
 * Required rather than defaulted, so a caller cannot silently omit it and
 * have this render "· 0 waiting" as though it were a fact it had checked.
 */
export function renderStatusLine(view: FixtureView, waitlistCount: number): string {
  // Total for the same reason `fixtureStatusWords` is, and it matters more
  // here: `fixtureView` passes a non-`open` lifecycle straight through as
  // `status`, the column has no CHECK constraint behind it, and this one
  // function renders the status on four pages including the dashboard. An
  // unmapped key is `undefined`, `escapeHtml` calls `.replace` on it, and the
  // page 500s — the identical failure the fallback three lines above exists
  // to prevent. Same wording, deliberately, rather than a second phrase for
  // the same admission.
  const label = STATUS_LABEL[view.status];
  // The stored value reaches a class attribute, so it is escaped like every
  // other interpolation (Constraint 6). For a lifecycle this build knows the
  // output is unchanged; for one it does not, the value is a database string
  // and not markup.
  const badge = `<p class="status-badge status-${escapeHtml(view.status)}">${escapeHtml(label ?? UNKNOWN_STATUS_WORDS)}</p>`;
  // No bar on a fixture that is not taking answers. For `cancelled` and
  // `played` the reason is that nobody can join. For `scheduled` it is the
  // distinction `fixtureView`'s own early return already draws for
  // `spotsLeft`: nobody has been asked yet, so an empty bar — amber, because
  // an empty squad is below any minimum — would raise an alarm about a
  // question the organiser has not put to anybody. An unrecognised lifecycle
  // is guarded the same way and for a stronger reason: the badge has just
  // admitted the state could not be read, and a bar underneath it would draw
  // a confident proportion about a fixture nothing is known about.
  if (label === undefined) return badge;
  if (view.status === "cancelled" || view.status === "played" || view.status === "scheduled") return badge;

  // Rounded down to a declared 5% step: the CSP forbids a style attribute, so
  // the width can only be one of the classes FIXTURE_STYLES_CSS declares.
  // `Math.floor(ratio * 20) * 5` reaches 100 only at a genuinely full squad,
  // and the clamp keeps a 14-of-10 fixture at a full bar rather than an
  // overflowing one.
  const ratio = view.maxPlayers === 0 ? 0 : view.inCount / view.maxPlayers;
  const pct = Math.min(100, Math.floor(ratio * 20) * 5);
  const short = view.inCount < view.minPlayers ? " short" : "";
  const waiting = waitlistCount > 0 ? ` · ${waitlistCount} waiting` : "";
  return `${badge}
    <div class="capacity">
      <div class="track"><span class="fill${short} w-${pct}"></span></div>
      <p class="spots"><span class="count">${view.inCount} of ${view.maxPlayers}</span> in${escapeHtml(waiting)}</p>
    </div>`;
}

/**
 * The two response buttons, with the viewer's current answer shown in the
 * control itself rather than only in a sentence above it (M10 §3.1).
 *
 * Driven by `status` — what the server recorded — and never by `?intent=`,
 * which is what the player *tapped* and exists on exactly one render. Those
 * two differ in the case that matters: a player who taps "I'm in" on a full
 * fixture is recorded `waitlisted`, and echoing their intent would show them a
 * solid green confirmation of a place they do not have (BR-5). The waitlisted
 * state gets its own amber treatment and its own label, so it is a positive
 * signal rather than the absence of one.
 *
 * Shared with the dashboard's cards, which post the same two intents to a
 * different action with a hidden fixture id. One renderer, because two copies
 * of "what does 'in' look like" is how the two pages start disagreeing.
 */
export function renderResponseButtons(action: string, status: ResponseStatus, hidden = ""): string {
  // `expected` on the unanswered "I'm in" (M52): before it, both buttons
  // rendered identically and the most-used screen in the product gave no
  // signal which answer was the positive one. Not `primary` — that is the same
  // accent fill as `chosen-in`, so it would make "not answered" look like
  // "said yes", which is what M10 §3.1 took off these pages. See
  // FIXTURE_STYLES_CSS for the outline treatment that keeps the three states
  // tellable apart without colour.
  const inClass =
    status === "in"
      ? "button chosen-in"
      : status === "waitlisted"
        ? "button chosen-waiting"
        : status === "out"
          ? "button"
          : "button expected";
  const outClass = status === "out" ? "button chosen-out" : "button";
  const inLabel = status === "waitlisted" ? "I'm in · waiting" : "I'm in";
  // A tick only on the settled answer. A waitlisted player has not got what
  // they asked for, so nothing here may read as a confirmation.
  // `&nbsp;`, not a space: the button is a flex container, and a text node's
  // leading space is dropped there, so a plain space rendered "✓I'm in".
  const tick = status === "in" ? `${icon("tick")}&nbsp;` : "";
  // And a cross on a recorded "out" (M65). Before it, the only difference
  // between "you have not answered" and "you said no" was a slightly darker
  // beige on one button and the headline above — and two players who had
  // just tapped "Can't make it" tapped again, one of them on "I'm in".
  const cross = status === "out" ? `${icon("cross")}&nbsp;` : "";

  return `
    <form method="post" action="${escapeHtml(action)}" class="responses">${hidden}
      <button type="submit" class="${inClass}" name="intent" value="in" aria-pressed="${status === "in" || status === "waitlisted"}">${tick}${escapeHtml(inLabel)}</button>
      <button type="submit" class="${outClass}" name="intent" value="out" aria-pressed="${status === "out"}">${cross}Can't make it</button>
    </form>`;
}

/**
 * The question asked instead of the buttons when a player's answer would
 * reverse the one they gave seconds ago (M65, `SetResponseOutcome`
 * `confirm-change`).
 *
 * One form, one intent: the confirm button re-posts exactly what they just
 * posted, plus the `confirm` flag the capacity object looks for. Keeping the
 * current answer is a plain link back to the page — a `GET` that writes
 * nothing, so the "no" cannot itself be a slip that records something.
 *
 * Shared by the response page, the dashboard card and the game page for the
 * same reason `renderResponseButtons` is: one copy of what the question looks
 * like, or the three pages start asking it differently.
 */
export function renderChangeGuard(params: {
  action: string;
  guard: ChangeGuard;
  /** Where "keep my answer" goes: the page itself, without the guard. */
  keepHref: string;
  hidden?: string;
}): string {
  const { action, guard, keepHref } = params;
  const hidden = params.hidden ?? "";
  const said =
    guard.currentStatus === "out"
      ? "You said you can't make it a moment ago."
      : guard.currentStatus === "waitlisted"
        ? "You joined the waitlist a moment ago."
        : "You said you're in a moment ago.";
  const change = guard.intent === "in" ? "Change that to I'm in?" : "Change that to can't make it?";
  const yes = guard.intent === "in" ? "Yes, change to I'm in" : "Yes, I can't make it";
  const keep = guard.currentStatus === "out" ? "No, keep can't make it" : "No, keep me in";

  return `
      <h2 class="viewer-headline">${escapeHtml(said)}</h2>
      <p class="change-guard">${escapeHtml(change)}</p>
      <form method="post" action="${escapeHtml(action)}" class="responses">${hidden}
        <input type="hidden" name="confirm" value="1">
        <button type="submit" class="button expected" name="intent" value="${guard.intent}">${escapeHtml(yes)}</button>
        <a class="button quiet" href="${escapeHtml(keepHref)}">${escapeHtml(keep)}</a>
      </form>`;
}

/**
 * Whether the M65 question belongs on this card: the guard names it, and the
 * answer it would reverse is still the recorded one. A stale query — the
 * player confirmed in another tab, or the window passed and they changed it —
 * shows the ordinary buttons, because the question would be about an answer
 * they no longer hold.
 */
export function changeGuardFor(
  status: ResponseStatus,
  guard: { fixtureId: string; intent: ResponseIntent } | undefined,
  fixtureId: string,
): ChangeGuard | undefined {
  if (guard === undefined || guard.fixtureId !== fixtureId) return undefined;
  if (status !== "in" && status !== "out" && status !== "waitlisted") return undefined;
  if (answerOf(status) === guard.intent) return undefined;
  return { currentStatus: status, intent: guard.intent };
}

function renderButtons(options: FixturePageOptions): string {
  return renderResponseButtons(`/r/${encodeURIComponent(options.token)}`, options.viewer.status);
}

/**
 * What answering yes would actually do, on a fixture with no room left.
 *
 * Shown where the tap happens rather than as a status line above it, and only
 * to a viewer who could still take that place: `pending`, or `out` and
 * entitled to change their mind. Someone already `in` is not going to join a
 * waitlist, and someone already `waitlisted` has a headline saying precisely
 * where they are — offering to put them on it would read as though they were
 * not on it.
 *
 * Exported and called from `renderRow` in `src/views/dashboard.ts` (M10 whole-
 * branch review, Important 2), for the same reason `renderResponseButtons` is
 * shared rather than copied: the dashboard's card already shows
 * `renderStatusLine`'s full bar directly above the same live "I'm in"
 * button, so it is exactly as capable of the §3.4 misreading as this page —
 * §3.1's whole premise is that the two pages must not be able to disagree
 * about what "in" looks like, and a warning that existed on only one of them
 * would be that disagreement in a different shape.
 */
export function renderFullWarning(
  view: FixtureView,
  viewer: Pick<FixturePageOptions["viewer"], "status">,
  waitlistCount: number,
): string {
  if (view.spotsLeft > 0) return "";
  if (viewer.status !== "pending" && viewer.status !== "out") return "";
  return `<p class="full-warning">The squad is full — answering yes puts you ${ordinal(waitlistCount + 1)} on the waitlist.</p>`;
}

function renderReadOnlyNotice(reason: ReadOnlyReason): string {
  const message =
    reason === "played"
      ? "This game has already been played. Responses are closed."
      : reason === "cancelled"
        ? "This fixture was cancelled. Responses are closed."
        : reason === "not-open"
          ? "Responses for this fixture aren't open yet. Check back closer to kick-off."
          : "You're no longer on the squad for this game, so there's nothing to respond to here. If that doesn't sound right, check with whoever organises it.";
  return `<p class="read-only">${escapeHtml(message)}</p>`;
}

/**
 * Which state the answer block is in (M20 B7): one card carrying the viewer's
 * own state — their headline, the buttons or the read-only sentence, and the
 * pre-tap warning — said once, with the fixture's impersonal facts below it
 * rather than interleaved with them.
 *
 * The class names a *state*, not a colour, so a retint never needs a markup
 * change. `readOnly` wins over every status because a closed page has no
 * question to answer: a viewer recorded `in` on a played fixture is `closed`,
 * not `going`, and the block must not offer the going treatment to somebody
 * who cannot act.
 *
 * Exported and called from `renderRow` in `src/views/dashboard.ts` for the
 * same reason `viewerHeadlineOpen` and `renderResponseButtons` are: two
 * copies of "what state is this viewer in" is how the two pages start
 * disagreeing about it.
 */
export function answerStateOf(status: ResponseStatus, readOnly: boolean): string {
  if (readOnly) return "closed";
  return status === "waitlisted" ? "waiting" : status === "in" ? "going" : status === "out" ? "declined" : "open";
}

/**
 * Render the page a player sees when they tap their response link.
 *
 * Server-rendered only — no `<script>`, no auto-submit (TR-4, TR-15). Both
 * response actions are ordinary form submits; the button that carries the
 * viewer's answer is decided by `viewer.status`, not by `?intent=` — see
 * `renderResponseButtons`.
 */
/**
 * The way back into the app for a reader with no session (M63).
 *
 * The signed-in header's "Games" link would bounce them to sign-in with no
 * explanation (`LayoutOptions.nav` in `src/views/layout.ts`), so instead the
 * page says what signing in buys, in the shape the leave page already uses.
 * Sign-in carries no return-to parameter; the dashboard it lands on is where
 * this link is promising to take them anyway.
 */
function renderSignInOffer(): string {
  return `<p class="sign-in-offer"><a href="${escapeHtml(SIGN_IN_PATH)}">Sign in to see all your games and respond from the app.</a></p>`;
}

export function renderFixturePage(options: FixturePageOptions): string {
  const { gameName, venueName, kicksOffAtLocal, view, squad, inCount, viewer, readOnlyReason, pushOffer, token } =
    options;
  const teams = options.teams ?? null;

  const headline = viewerHeadline(viewer, readOnlyReason);
  // A waitlisted viewer's headline gets the same warn treatment the roster
  // already uses for a waitlisted row, so it reads as unmistakably different
  // from the solid green "confirmed" badge that may sit right below it
  // (BR-5) — and is placed above that badge, not below, so it is the first
  // thing read, not a correction to something read already.
  const headlineClass = `viewer-headline${viewer.status === "waitlisted" ? " warn" : ""}`;

  const body = `
    <h1>${escapeHtml(gameName)}</h1>
    ${view.status === "cancelled" ? renderCancelledBanner(options.cancellationReason ?? null) : ""}
    <p class="venue">${escapeHtml(venueName)}</p>
    <p class="kickoff">${escapeHtml(kicksOffAtLocal)}</p>
    <section class="answer answer-${answerStateOf(viewer.status, readOnlyReason !== undefined)}">
      ${
        options.changeGuard !== undefined && readOnlyReason === undefined
          ? renderChangeGuard({
              action: `/r/${encodeURIComponent(token)}`,
              guard: options.changeGuard,
              keepHref: `/r/${encodeURIComponent(token)}`,
            })
          : `${headline ? `<h2 class="${headlineClass}">${escapeHtml(headline)}</h2>` : ""}
      ${readOnlyReason ? renderReadOnlyNotice(readOnlyReason) : renderButtons(options) + renderFullWarning(view, viewer, options.waitlistCount)}`
      }
    </section>
    ${view.status === "cancelled" ? "" : renderStatusLine(view, options.waitlistCount)}
    ${renderNudge(view)}
    ${renderOverCapacity(view)}
    ${
      pushOffer === undefined
        ? ""
        : renderPushOffer({
            heading: "Get these on your phone",
            // Says nothing about "your account" — this page's whole audience
            // is signed out (M14 Task 12 review, minors), so there is no
            // usable link to promise them one. "Your phone's notification
            // settings" is true and reachable for every reader here.
            intro:
              "Get a push notification instead of waiting for an email — reminders, and a place freeing up if you're ever on a waitlist. You can turn this off any time from your phone's notification settings.",
            vapidPublicKey: pushOffer.vapidPublicKey,
            token,
            // Not personalised: BR-33 can hide the squad list, so this page
            // cannot always name its viewer, and a generic caption beats a
            // sometimes-wrong one.
            defaultDeviceName: "My phone",
          })
    }
    ${renderPublishedTeamsSection(teams, squad)}
    <h2>Squad</h2>
    ${renderSquadSection(squad, inCount, viewer.playerId)}
    ${options.mute === undefined ? "" : renderMuteControls(options.mute)}
    ${options.nav === undefined ? renderSignInOffer() : ""}
    ${renderFreshness(`/r/${encodeURIComponent(token)}`)}
  `;

  return layout({
    nav: options.nav,
    title: `${gameName} — Make The Team`,
    body,
    // `TEAM_PICKER_CSS` is the owner picker's block, reused here because the
    // line-ups a player reads are rendered by the same `renderTeamSides` the
    // owner's read-only view uses — a second block styling the same markup is
    // how the two pages start looking like different products. Included
    // unconditionally: a stylesheet that appeared and disappeared with the
    // fixture's publish state is a harder thing to reason about than a few
    // unused rules. `PUSH_STYLES_CSS` joins it on the same grounds — the
    // one-time offer is the rare case, not the common one.
    // `MUTE_CSS` on the same "unconditional block, conditional markup" footing
    // as `PUSH_STYLES_CSS` above, and with all-new selectors, so its position
    // here changes nothing already on the page.
    pageStyles: [FIXTURE_STYLES_CSS, SQUAD_STYLES_CSS, TEAM_PICKER_CSS, PUSH_STYLES_CSS, FRESHNESS_CSS, MUTE_CSS],
    // Unlike the styles above, the script is opted in only when the markup
    // that needs it exists: `pushOffer` is the one thing on this page that is
    // not always rendered the way `.install`'s hidden elements always are on
    // the account page, and a page carrying `PUSH_SUBSCRIBE_JS` with no
    // button in its DOM for it to find is exactly the gap
    // `test/routes/signin.test.ts`'s "must carry the enhancement it is
    // listed for" assertion exists to catch.
    // The freshness bar is on every render of this page, so its block is
    // unconditional; the push one keeps its own condition above.
    pageScripts: pushOffer === undefined ? [FRESHNESS_JS] : [PUSH_SUBSCRIBE_JS, FRESHNESS_JS],
  });
}
