import {
  ACCOUNT_PATH,
  ADMIN_ALLOWLIST_PATH,
  ADMIN_DELIVERY_PATH,
  ADMIN_NOTIFICATIONS_PATH,
  ADMIN_USAGE_PATH,
  ADMIN_PATH,
  ADMIN_SIGNIN_DOCTOR_PATH,
  DASHBOARD_PATH,
  DELETE_ACCOUNT_PATH,
  fixtureAsPlayerPath,
  gameAsPlayerPath,
  gamePastFixturesPath,
  NEW_GAME_PATH,
  OFFLINE_PATH,
  PASSKEYS_PATH,
  PRIVACY_PATH,
  SIGN_IN_PATH,
} from "../../src/auth/paths.js";
import type { World } from "./world.js";

export type Persona = "anonymous" | "owner" | "player";

export interface CataloguePage {
  /** Stable slug. Used in test names and screenshot filenames. */
  id: string;
  title: string;
  /** Built from the seeded world, for parameterised routes. */
  path: (world: World) => string;
  persona: Persona;
  /** What this page is for — read by a human, and later by the guide. */
  note: string;
  /**
   * The HTTP status this page is *supposed* to answer with. Defaults to 200.
   *
   * Declared per page rather than assumed, because Chromium logs "Failed to
   * load resource: the server responded with a status of 404" as a console
   * error for the navigation itself — so the 404 page trips the console gate
   * simply by being a 404. Naming the expected status here lets the gate
   * discount exactly that message and nothing else.
   */
  expectedStatus?: number;
}

/**
 * Every page the app renders, in one list.
 *
 * Three consumers iterate it: the console/CSP gate, the visual capture, and
 * (in its own later spec) the product guide generator. One list means a page
 * cannot be documented without being CSP-checked, or checked without being
 * documented — `test/security/csp.test.ts` enumerated pages by hand and had
 * silently drifted to cover no `/g/*` page at all, which is the failure
 * `catalogue.spec.ts` now makes impossible.
 */
export const CATALOGUE: CataloguePage[] = [
  {
    id: "home",
    title: "Home",
    path: () => "/",
    persona: "anonymous",
    note: "The holding page an unauthenticated visitor lands on.",
  },
  {
    id: "privacy",
    title: "Privacy",
    path: () => PRIVACY_PATH,
    persona: "anonymous",
    note: "What the product holds about a person, and the four things erasure cannot reach. Anonymous on purpose: it has to be readable before anybody hands over an address.",
  },
  {
    id: "sign-in",
    title: "Sign in",
    path: () => SIGN_IN_PATH,
    persona: "anonymous",
    note: "Email field plus the passkey affordance, which script reveals.",
  },
  {
    id: "dashboard",
    title: "Dashboard",
    path: () => DASHBOARD_PATH,
    persona: "owner",
    note: "A player's games and the fixtures awaiting an answer.",
  },
  {
    id: "passkeys",
    title: "Passkeys",
    path: () => PASSKEYS_PATH,
    persona: "owner",
    note: "Register and manage passkeys. All of its behaviour is script.",
  },
  {
    id: "delete-account",
    title: "Delete my data",
    // The `player` persona, not `owner`: the seeded owner is their game's only
    // organiser, so they get the refusal state, which carries no form at all.
    // The joined member reaches the `offer` state — the branch with the
    // destructive button on it, and the one worth putting in front of a
    // browser and a CSP.
    path: () => DELETE_ACCOUNT_PATH,
    persona: "player",
    note: "Where a player schedules their own erasure, 48 hours out, and cancels it.",
  },
  {
    id: "account",
    title: "Your account",
    path: () => ACCOUNT_PATH,
    // The `owner` persona: the seeded owner has fixtures, so the history list
    // renders with rows rather than as its empty state, which is the version
    // worth putting in front of a browser and a CSP.
    persona: "owner",
    note: "A player's own record: their name (editable), their email (not), how they sign in, their push notification devices (M14), and their last 20 fixtures across every game.",
  },
  {
    id: "new-game",
    title: "Set up a game",
    path: () => NEW_GAME_PATH,
    persona: "owner",
    note: "The game creation form — the app's largest form.",
  },
  {
    id: "game-overview",
    title: "Game overview",
    path: (w) => `/g/${w.gameId}`,
    persona: "owner",
    note: "Squad, fixtures, invite link, QR code, and the J6a squad controls.",
  },
  {
    id: "past-fixtures",
    title: "Past fixtures",
    path: (world) => gamePastFixturesPath(world.gameId),
    persona: "owner",
    note: "The fixtures a game has already had — every one for an organiser, cancelled ones included; the played ones a member was in.",
  },
  {
    id: "payments-setup",
    title: "Track payments",
    path: (w) => `/g/${w.busyGameId}/payments/setup?price=5&from=2026-01-01`,
    persona: "owner",
    note: "M70's setup, second step: what everybody owes today. The busy game is never set up, so the page stays reachable; a GET that writes nothing.",
  },
  {
    id: "payments",
    title: "Payments",
    path: (w) => `/g/${w.gameId}/payments`,
    persona: "owner",
    note: "Everybody's balance, biggest debt first, and the cost per player (M70). Organiser only.",
  },
  {
    id: "player-payments",
    title: "One player's payments",
    path: (w) => `/g/${w.gameId}/payments/player/${w.memberPlayerId}`,
    persona: "owner",
    note: "A player's matches, payments and corrections, and the controls to record one (M70). Organiser only: no player sees their own.",
  },
  {
    id: "player-game",
    title: "Game (player)",
    path: (world) => `/g/${world.gameId}`,
    persona: "player",
    note: "A member's view of a game: who's playing this week, and what's coming up.",
  },
  {
    id: "owner-fixture",
    title: "Fixture (organiser)",
    // The *busy* game's fixture (M52): full, with people waiting and a guest
    // on it. Captured on the thin fixture, this page showed nought in, no
    // waitlist labels, no guest row and an empty picker — none of the density
    // it exists to manage, which is why the design review could only say the
    // capture was not evidence either way.
    path: (world) => `/g/${world.busyGameId}/f/${world.busyFixtureId}`,
    persona: "owner",
    // Extended rather than joined by a second entry: the team picker (BR-35)
    // is a fragment of *this* page, not a page of its own, and a second
    // catalogue row for the same route would run the same console/CSP gate
    // twice while `catalogue.spec.ts`'s ROUTE_TO_ID still mapped the route to
    // one of them.
    note:
      "One fixture as its organiser sees it: everyone's state, the controls to change it, " +
      "and the team picker — the only owner page carrying script (TEAM_PICKER_JS).",
  },
  {
    id: "owner-fixture-correction",
    title: "Fixture played last night, still correctable (M64)",
    // The same route as `owner-fixture`, in the one state neither the busy
    // fixture (open) nor the four-week history (locked) can show: played,
    // nothing filed, so the squad controls and the picker are back under a
    // note saying until when. The note is the piece with a shape.
    path: (w) => `/g/${w.gameId}/f/${w.lastNightFixtureId}`,
    persona: "owner",
    note: "An organiser correcting who played and which side they were on after full time, before the result locks.",
  },
  {
    id: "player-fixture",
    title: "Fixture (player)",
    // The same route as `owner-fixture` above, and a different page: a member
    // gets `renderPlayerFixturePage`, which shares almost nothing with the
    // organiser's view. It had no entry at all until M56, so nobody had ever
    // looked at it rendered — and what a look would have shown is that its
    // "You're on Reds." line, the one BR-35 §5 says a player must not be able
    // to miss, was rendering as plain body text because the block declaring
    // `.your-side` was the picker's and this page does not load it.
    path: (w) => `/g/${w.gameId}/f/${w.fixtureId}`,
    persona: "player",
    note:
      "One fixture as a member sees it: the squad, the result panel, the published teams " +
      "and their own side — the only per-fixture URL a player has.",
  },
  {
    id: "game-overview-as-player",
    title: "Game overview, seen as a player (M61)",
    // The same route and the same persona as `game-overview`, and a different
    // page: `?as=player` sends the organiser down the member branch, so what
    // renders is `renderPlayerGamePage` plus a banner. Entered here rather
    // than trusted to the string tests because the banner is the one piece of
    // this feature with a shape — an unstyled advisory line under the h1 is
    // exactly the kind of thing `toContain` cannot see.
    path: (w) => gameAsPlayerPath(w.gameId),
    persona: "owner",
    note: "An organiser reading their own game page as the squad reads it.",
  },
  {
    id: "owner-fixture-as-player",
    title: "Fixture, seen as a player (M61)",
    path: (w) => fixtureAsPlayerPath(w.gameId, w.fixtureId),
    persona: "owner",
    note: "An organiser reading their own fixture page as the squad reads it.",
  },
  {
    id: "team-picker",
    title: "Pick the teams",
    // The busy fixture too: a picker with nobody in it is two empty columns.
    path: (w) => `/g/${w.busyGameId}/f/${w.busyFixtureId}/teams`,
    // The organiser can reach it too, and this is the persona the seeded
    // world already has entitled for this fixture. What a delegate sees
    // differs only by the opening sentence, which
    // test/routes/picker-delegation.test.ts pins; the squad rows with their
    // controls (M66) render for the organiser and the delegate alike.
    persona: "owner",
    note:
      "M29's standalone picker: the same team picker the organiser's fixture page carries, " +
      "on a page of its own for whoever they handed the pick to — with the squad and its " +
      "mark-in/mark-out and guest controls above it since M66.",
  },
  {
    id: "edit-game",
    title: "Edit game",
    path: (w) => `/g/${w.gameId}/edit`,
    persona: "owner",
    note: "The same form as creation, populated, plus the edit-only Notifications section (M26).",
  },
  {
    id: "invite-order",
    title: "Invite order",
    path: (world) => `/g/${world.gameId}/invites`,
    persona: "owner",
    note:
      "Who the game asks first, and in what order everyone else follows (M34). " +
      "Entirely scriptless — a select per member and a number per group — so it " +
      "is also the check that the gating editor works with no JavaScript at all.",
  },
  {
    id: "game-message",
    title: "Message the squad",
    path: (w) => `/g/${w.gameId}/message`,
    persona: "owner",
    note: "M15's game-scoped quick message: everyone in the squad, no audience radios.",
  },
  {
    id: "fixture-message",
    title: "Message a fixture's squad",
    path: (w) => `/g/${w.gameId}/f/${w.fixtureId}/message`,
    persona: "owner",
    note: "M15's fixture-scoped quick message: the four response-derived audiences, and both channel checkboxes.",
  },
  {
    id: "archive-game",
    title: "Archive this game?",
    path: (w) => `/g/${w.gameId}/archive`,
    persona: "owner",
    note:
      "The owner's confirmation before archiving (M41): says how many " +
      "upcoming fixtures will be called off and how many players told. A " +
      "GET that writes nothing, so capturing it leaves the world live.",
  },
  {
    id: "add-guest",
    title: "Add a guest",
    path: (w) => `/g/${w.busyGameId}/f/${w.busyFixtureId}/guest/add`,
    persona: "owner",
    note:
      "Adding a guest, on its own page since M52 — it was a form at the foot " +
      "of the organiser's fixture page, which is the longest in the product. " +
      "Captured on the busy fixture, so the over-capacity wording shows.",
  },
  {
    id: "rotate-invite",
    title: "Replace the invite link?",
    path: (w) => `/g/${w.gameId}/invite/rotate`,
    persona: "owner",
    note:
      "The owner's confirmation before rotating the invite link (M52). A GET " +
      "that only ever renders the question, so capturing it leaves the link " +
      "live — which is the whole reason the page exists.",
  },
  {
    id: "fixture-timeline",
    title: "Fixture timeline",
    path: (w) => `/g/${w.gameId}/f/${w.fixtureId}/timeline`,
    persona: "owner",
    note:
      "M46's audit trail for one fixture: what happened and when, read from " +
      "audit_log and notification_log and never written to. Organiser only — " +
      "it names every player's answer, so a member reaching it would be a " +
      "squad list nobody asked for.",
  },
  {
    id: "remove-member",
    title: "Remove a member",
    path: (w) => `/g/${w.gameId}/squad/${w.memberPlayerId}/remove`,
    persona: "owner",
    note: "J6a's confirmation page, stating the consequences from live rows.",
  },
  {
    id: "squad-member",
    title: "Squad member",
    path: (w) => `/g/${w.gameId}/squad/${w.memberPlayerId}`,
    persona: "owner",
    note: "One squad member as their organiser sees them — name, email, role, joined date, and deliberately no history.",
  },
  {
    id: "join",
    title: "Join a squad",
    path: (w) => `/j/${w.inviteToken}`,
    persona: "anonymous",
    note: "The public invite page. Reachable by anyone holding the link.",
  },
  {
    id: "join-confirm",
    title: "Confirm a join",
    path: (w) => `/join/${w.freshJoinToken}`,
    persona: "anonymous",
    note:
      "M39's confirmation-link landing page (BR-50): \"Join the squad as Name?\" with " +
      "one button. GET only — a fresh, unconsumed token, since GET writes nothing and " +
      "consuming it here would leave nothing for a real click to do.",
  },
  {
    id: "respond",
    title: "Respond to a fixture",
    path: (w) => `/r/${w.responseToken}`,
    persona: "anonymous",
    note: "Where a reminder email lands. Token-authenticated, no session — so it ends with a sign-in offer (M63).",
  },
  {
    id: "respond-signed-in",
    title: "Respond to a fixture, from the installed app",
    path: (w) => `/r/${w.responseToken}`,
    persona: "player",
    note:
      "The same page as a push notification opens it inside the installed app, where there is " +
      "no browser chrome to go back with: a session is on the request, so the signed-in header " +
      "is the way back and there is no sign-in offer (M63).",
  },
  {
    id: "leave",
    title: "Leave a game",
    path: (world) => `/leave/${world.leaveToken}`,
    persona: "anonymous",
    note: "The confirmation a player reaches from the leave link in any email.",
  },
  {
    id: "cancel",
    title: "Call a fixture off",
    path: (w) => `/cancel/${w.cancelToken}`,
    persona: "anonymous",
    note: "An owner's one-tap link out of the fixture-needs-attention email.",
  },
  {
    id: "call-off",
    title: "Call a fixture off, signed in",
    path: (w) => `/g/${w.gameId}/f/${w.fixtureId}/cancel`,
    persona: "owner",
    note:
      "M71's confirmation, reached from the organiser's fixture page. A GET " +
      "that writes nothing, so capturing it leaves the fixture on.",
  },
  {
    id: "link-not-found",
    title: "We can't find that page",
    path: () => "/j/00000000-0000-4000-8000-000000000000",
    persona: "anonymous",
    note: "The 404 behind a link somebody actually tapped — a rotated invite link, or a game they are not in (M38).",
    expectedStatus: 404,
  },
  {
    id: "join-member",
    title: "Join a squad, as somebody already in it",
    path: (w) => `/j/${w.inviteToken}`,
    persona: "player",
    note: "The invite page's banner for a signed-in member (M38) — deliberately a banner, not a redirect, so an organiser can still preview their own link.",
  },
  {
    id: "not-found",
    title: "Not found",
    path: () => "/definitely-not-a-page",
    persona: "anonymous",
    note: "The 404. Carries the same CSP as everything else.",
    expectedStatus: 404,
  },
  {
    id: "offline",
    title: "No connection",
    path: () => OFFLINE_PATH,
    persona: "anonymous",
    note: "What an installed app shows when a navigation fails with no network.",
  },
];

/**
 * Routes that render no page, or no page reachable without state this
 * catalogue does not build. Every entry carries its reason: an unexplained
 * exclusion is exactly how the old hand-written enumeration lost coverage.
 */
export const NOT_CATALOGUED = new Map<string, string>([
  [
    ADMIN_ALLOWLIST_PATH,
    "reachable only with state this catalogue does not build: user.is_admin, " +
      "which no UI sets (it is flipped by the operator in SQL). Its rendered " +
      "output and status codes are pinned in test/routes/admin.test.ts and " +
      "the TR-16 sweep in test/routes/signin.test.ts; its style block is " +
      "hashed like every other by test/security/csp.test.ts.",
  ],
  [
    ADMIN_PATH,
    "reachable only with user.is_admin, which no UI sets — same exclusion " +
      "and same coverage as the allow-list entry above (M17).",
  ],
  [
    ADMIN_SIGNIN_DOCTOR_PATH,
    "reachable only with user.is_admin, which no UI sets — same exclusion " +
      "and same coverage as the allow-list entry above (M17).",
  ],
  [
    ADMIN_DELIVERY_PATH,
    "reachable only with user.is_admin, which no UI sets — same exclusion " +
      "and same coverage as the allow-list entry above (M17).",
  ],
  [
    ADMIN_USAGE_PATH,
    "reachable only with user.is_admin, which no UI sets — same exclusion " +
      "and same coverage as the allow-list entry above (M32).",
  ],
  [
    ADMIN_NOTIFICATIONS_PATH,
    "reachable only with user.is_admin, which no UI sets — same exclusion " +
      "as the allow-list entry above, covered by test/routes/admin-notifications.test.ts (M37).",
  ],
  ["/robots.txt", "plain text, no document, no CSP surface"],
  ["/sign-in/complete", "a redirect-through, not a page anyone dwells on"],
  ["/manifest.webmanifest", "JSON, no document, no CSP surface — covered by pwa.spec.ts instead"],
  ["/icon-192.png", "a binary image, no document, no CSP surface"],
  ["/icon-512.png", "a binary image, no document, no CSP surface"],
  ["/apple-touch-icon.png", "a binary image, no document, no CSP surface"],
  ["/sw.js", "a script with its own standalone CSP, not the page policy — covered by pwa.spec.ts instead"],
]);
