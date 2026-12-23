import type { GuideWorld } from "./guide-world.js";

export interface Shot {
  /** Stable slug — the image filename and the manifest key. */
  id: string;
  /** The chapter slug this shot belongs to, without `.md`. */
  chapter: string;
  title: string;
  /** The route pattern, for the manifest. Not used to navigate. */
  route: string;
  /** What this screenshot shows, in plain language. Written, not derived. */
  shows: string;
  path: (w: GuideWorld) => string;
  /**
   * `"player"` signs in as a squad member who is not the game's organiser —
   * `signInAs` says which one. Added for M25's result-panel shot: every
   * other player-facing page in this guide is reached anonymously, through a
   * token, but the result panel's writable state as a *second* voter (an
   * Agree button, someone else's claim already on the row) can only be shown
   * from a signed-in, non-owner session, since `/g/:id/f/:fixtureId` has no
   * token form.
   */
  persona: "anonymous" | "organiser" | "player";
  /** Required when `persona` is `"player"` — which squad member to sign in as. */
  signInAs?: (w: GuideWorld) => string;
  /**
   * Capture just this element rather than the whole page.
   *
   * Three chapters need a picture of `/g/:id` for three different reasons.
   * Photographing the full page each time would write three byte-identical
   * PNGs under three names — duplication a reader gains nothing from, and
   * three times the churn. Scoping each to the part its chapter is about
   * makes every image earn its place.
   *
   * Note `ul.squad` matches **two** lists on that page — the squad and the
   * fixtures below it — so a selector for the squad must pin the first, or
   * Playwright's strict mode fails the run.
   */
  element?: string;
  /**
   * A `<summary>` to click open before the shot is measured and taken.
   *
   * M12 §2.4 put the QR code behind a `<details>` disclosure. A closed
   * `<details>` hides its contents, so an `element` selector pointing inside
   * one measures a box that is not the thing the chapter is about — the
   * `invite-qr` shot came back as a photograph of the Replace button and the
   * top of the squad, with no QR code in it at all, and nothing failed: the
   * locator resolved, a box came back, a PNG was written. Opening the
   * disclosure first is what makes the shot show what its caption claims.
   */
  expand?: string;
  /**
   * With `element`, extend the shot down to the bottom of this element too.
   *
   * Standings and Your record are a heading, a table and a note with no
   * wrapper around them, so no single selector's box holds the section.
   */
  through?: string;
}

export const CHAPTERS = [
  { slug: "01-setting-up-a-game", title: "Setting up a game" },
  { slug: "02-inviting-your-squad", title: "Inviting your squad" },
  { slug: "03-answering-a-reminder", title: "Answering a reminder" },
  { slug: "04-when-someone-drops-out", title: "When someone drops out" },
  { slug: "05-running-your-squad", title: "Running your squad" },
  { slug: "06-calling-a-fixture-off", title: "Calling a fixture off" },
  { slug: "07-your-own-fixtures", title: "Your own fixtures" },
] as const;

export const SHOTS: Shot[] = [
  {
    id: "sign-in",
    chapter: "01-setting-up-a-game",
    title: "Signing in",
    route: "/sign-in",
    shows: "The sign-in page: one email field, and a passkey option below it.",
    path: () => "/sign-in",
    persona: "anonymous",
  },
  {
    id: "new-game",
    chapter: "01-setting-up-a-game",
    title: "The new game form",
    route: "/g/new",
    shows: "The form for a new game — name, venue, day, kickoff time, and squad sizes.",
    path: () => "/g/new",
    persona: "organiser",
  },
  {
    id: "game-overview",
    chapter: "01-setting-up-a-game",
    title: "Your game",
    route: "/g/:id",
    shows: "A game with fourteen members, the invite link and QR code, and the fixtures ahead.",
    path: (w) => `/g/${w.gameId}`,
    persona: "organiser",
  },
  {
    id: "invite",
    chapter: "02-inviting-your-squad",
    title: "The invite link",
    route: "/g/:id",
    shows: "The shareable link and its Copy button, as an organiser sees them.",
    path: (w) => `/g/${w.gameId}`,
    persona: "organiser",
    element: ".invite-link",
  },
  {
    id: "invite-qr",
    chapter: "02-inviting-your-squad",
    title: "The QR code",
    route: "/g/:id",
    shows:
      "The Show the QR code disclosure on the game page, opened, with the QR " +
      "code for the same invite link inside it.",
    path: (w) => `/g/${w.gameId}`,
    persona: "organiser",
    expand: ".qr-toggle > summary",
    element: ".qr-toggle",
  },
  {
    id: "join",
    chapter: "02-inviting-your-squad",
    title: "What a player sees",
    route: "/j/:token",
    shows: "The join page a player reaches from the link: a name and an email, nothing else.",
    path: (w) => `/j/${w.inviteToken}`,
    persona: "anonymous",
  },
  {
    id: "join-confirm",
    chapter: "02-inviting-your-squad",
    title: "Confirming the join",
    route: "/join/:jtoken",
    shows:
      "M39: the page the confirmation email's button opens — \"Join the squad " +
      "as Name?\" with one button, and nothing written until it's pressed.",
    path: (w) => `/join/${w.freshJoinToken}`,
    persona: "anonymous",
  },
  {
    id: "respond-pending",
    chapter: "03-answering-a-reminder",
    title: "Arriving from the email",
    route: "/r/:token",
    shows:
      "The page a player lands on from the email before they have answered: " +
      "the game, the time, and two untapped buttons.",
    path: (w) => `/r/${w.pendingToken}`,
    persona: "anonymous",
  },
  {
    id: "respond-in",
    chapter: "03-answering-a-reminder",
    title: "After you answer",
    route: "/r/:token",
    shows:
      "The same page once the player has tapped a button on it: \"You're in.\" " +
      "above the squad, with both buttons still there to change the answer.",
    path: (w) => `/r/${w.inToken}`,
    persona: "anonymous",
  },
  {
    id: "respond-waitlisted",
    chapter: "03-answering-a-reminder",
    title: "The waitlist",
    route: "/r/:token",
    shows: "A player who answered after the fixture filled, told their waitlist position.",
    path: (w) => `/r/${w.waitlistedToken}`,
    persona: "anonymous",
  },
  {
    id: "respond-squad-shown",
    chapter: "03-answering-a-reminder",
    title: "Who else is playing",
    route: "/r/:token",
    shows:
      "The squad list on the response page, with everyone's name and answer, which is " +
      "what a player sees while their organiser leaves the default setting on.",
    // The same page as `respond-in`, cropped to the squad list — reusing that
    // page's URL is deliberate (see `invite`/`invite-qr` above for the same
    // pattern), so this needs no game of its own.
    path: (w) => `/r/${w.inToken}`,
    persona: "anonymous",
    // M10 §3.5 regrouped the player-facing squad into a `<div class="squad">`
    // of chips (`src/views/fixture.ts`), replacing the `<ul class="squad">`
    // this selector used to target — left stale by that change since @guide
    // is excluded from the default browser run and CI, so nothing caught it
    // until this capture run failed partway through on "element has no box".
    element: ".squad",
  },
  {
    id: "respond-squad-hidden",
    chapter: "03-answering-a-reminder",
    title: "When it's turned off",
    route: "/r/:token",
    shows:
      "The response page for a game whose organiser has turned the setting off: a " +
      "headcount and the player's own answer, no other names.",
    path: (w) => `/r/${w.hiddenSquadToken}`,
    persona: "anonymous",
  },
  {
    id: "respond-out",
    chapter: "04-when-someone-drops-out",
    title: "Changing your mind",
    route: "/r/:token",
    shows: "A player who has said they cannot make it, and can still change back.",
    path: (w) => `/r/${w.outToken}`,
    persona: "anonymous",
  },
  {
    id: "leave",
    chapter: "04-when-someone-drops-out",
    title: "Leaving a game",
    route: "/leave/:token",
    shows:
      "The confirmation page reached from the footer of every email: what leaving " +
      "does, and the button that actually does it.",
    path: (w) => `/leave/${w.leaveToken}`,
    persona: "anonymous",
  },
  {
    id: "squad-controls",
    chapter: "05-running-your-squad",
    title: "The squad",
    route: "/g/:id",
    shows: "Each member's row, with a Manage disclosure that opens to the role button and the remove link.",
    path: (w) => `/g/${w.gameId}`,
    persona: "organiser",
    // The squad list, not the fixtures list below it — see `element` above.
    element: "ul.squad >> nth=0",
  },
  {
    id: "remove-member",
    chapter: "05-running-your-squad",
    title: "Removing someone",
    route: "/g/:id/squad/:playerId/remove",
    shows: "The confirmation page, naming the person and what removing them does.",
    path: (w) => `/g/${w.gameId}/squad/${w.removablePlayerId}/remove`,
    persona: "organiser",
  },
  {
    id: "edit-game",
    chapter: "05-running-your-squad",
    title: "Changing the details",
    route: "/g/:id/edit",
    shows: "The game's settings, filled in with what it currently uses.",
    path: (w) => `/g/${w.gameId}/edit`,
    persona: "organiser",
  },
  {
    id: "squad-visibility-checkbox",
    chapter: "05-running-your-squad",
    title: "Choosing who sees the squad",
    route: "/g/:id/edit",
    shows:
      "The Let players see who else is playing checkbox on the edit form, checked " +
      "because that's the default every game starts with.",
    path: (w) => `/g/${w.gameId}/edit`,
    persona: "organiser",
    element: '.switch-row:has(#squadVisibleToPlayers)',
  },
  {
    id: "notification-settings",
    chapter: "05-running-your-squad",
    title: "Choosing what your game sends",
    route: "/g/:id/edit",
    shows:
      "The Notifications section of the edit form on a phone: one row per message the game " +
      "sends, its timing in words with a Change timing disclosure, and an Email and a Push " +
      "box for each, all on by default.",
    path: (w) => `/g/${w.gameId}/edit`,
    persona: "organiser",
    // Not a bare `.notify-group`: M44's "Invites" fieldset carries the same
    // class, so that selector matches two elements and Playwright's strict
    // mode refuses it. The matrix table is what makes this the Notifications
    // one.
    element: ".notify-group:has(.notify-matrix)",
  },
  {
    id: "squad-member",
    chapter: "05-running-your-squad",
    title: "Looking somebody up",
    route: "/g/:id/squad/:playerId",
    shows:
      "A squad member's own small page: their name, their email address, whether " +
      "they're an organiser, and how long they've been in the squad — nothing about " +
      "what they've played.",
    path: (w) => `/g/${w.gameId}/squad/${w.removablePlayerId}`,
    persona: "organiser",
  },
  {
    id: "owner-fixture",
    chapter: "05-running-your-squad",
    title: "One fixture, as its organiser sees it",
    route: "/g/:id/f/:fixtureId",
    shows: "Everyone's answer for one fixture, with an In/Out segment beside each name.",
    path: (w) => `/g/${w.demoGameId}/f/${w.demoFixtureId}`,
    persona: "organiser",
  },
  {
    id: "owner-marked-in",
    chapter: "05-running-your-squad",
    title: "Answering for someone",
    route: "/g/:id/f/:fixtureId",
    shows: "A player marked in by the organiser, with the attribution line naming who did it.",
    path: (w) => `/g/${w.demoGameId}/f/${w.demoFixtureId}`,
    persona: "organiser",
    // Every one of these three shots is the same URL and (by the time any of
    // them is captured) the same final page — `buildOverrideDemo` finishes
    // driving both the mark-in and the guest-add before this run ever takes
    // a screenshot, so an unscoped capture here would be byte-identical to
    // `owner-fixture`. Scoping to the one row this shot is actually about
    // keeps that from happening, the same reason `squad-controls`/`invite`/
    // `invite-qr` above are each scoped to their own part of `/g/:id`.
    element: 'ul.squad li:has-text("Nadia Okafor")',
  },
  {
    id: "owner-guest-added",
    chapter: "05-running-your-squad",
    title: "A guest for one week",
    route: "/g/:id/f/:fixtureId",
    shows: "A guest in the squad list, marked as a guest, occupying a slot.",
    path: (w) => `/g/${w.demoGameId}/f/${w.demoFixtureId}`,
    persona: "organiser",
    element: 'ul.squad li:has-text("Jono Fielding")',
  },
  {
    id: "team-picker",
    chapter: "05-running-your-squad",
    title: "Picking the teams",
    route: "/g/:id/f/:fixtureId",
    shows:
      "The team picker below the squad on the same fixture page: the two sides " +
      "named, and every player who is in with a choice of the two beside their name.",
    // The same fixture page as `owner-fixture` above, scoped to the picker
    // itself — an unscoped shot here would be a second photograph of a page
    // this chapter already shows, for the same reason `invite`/`invite-qr`
    // are each scoped to their own part of `/g/:id`.
    //
    // Nobody in this world has been given a side, which is deliberate: it is
    // the state an organiser actually opens the picker in, and it keeps this
    // shot from depending on a pick that would have to be driven — and kept
    // in step with the prose — on every regeneration.
    path: (w) => `/g/${w.demoGameId}/f/${w.demoFixtureId}`,
    persona: "organiser",
    element: "#teams",
  },
  {
    id: "cancel",
    chapter: "06-calling-a-fixture-off",
    title: "Calling it off",
    route: "/cancel/:token",
    shows: "The cancellation page, with a box for the reason everyone will be told.",
    path: (w) => `/cancel/${w.cancelToken}`,
    persona: "anonymous",
  },
  {
    id: "dashboard",
    chapter: "07-your-own-fixtures",
    title: "Your fixtures",
    route: "/app",
    shows:
      "A fixture card for a player who is already in, with the buttons they'd use " +
      "to change their answer.",
    path: () => "/app",
    persona: "organiser",
    // Element-scoped, not full-page: `buildGuideWorld` creates a fresh game on
    // every capture run and nothing retires the previous ones, so the full
    // fixture list grows without bound across regenerations. The first card —
    // what a player actually acts on — stays a fixed size run to run.
    // `nth=0` pins it, matching `squad-controls` above, since `li.fixture-card`
    // matches every card on the page and Playwright's strict mode would
    // otherwise fail the run.
    element: "li.fixture-card >> nth=0",
  },
  {
    id: "result-panel",
    chapter: "07-your-own-fixtures",
    title: "Recording a result",
    route: "/g/:id/f/:fixtureId",
    shows:
      "A played fixture's result panel, as a player who was in it sees it: the " +
      "organiser's claim of a 3–1 score with its one backer, an Agree button to " +
      "back it, and the form to say something different happened instead.",
    path: (w) => `/g/${w.resultDemoGameId}/f/${w.resultDemoFixtureId}`,
    // Signed in as a squad member, not the organiser who filed the claim
    // this shot depends on — see `Shot.persona`'s own comment for why this
    // page needs a session rather than a token.
    persona: "player",
    signInAs: (w) => w.resultDemoPlayerEmail,
  },
  {
    id: "fixture-timeline",
    chapter: "05-running-your-squad",
    title: "What has happened",
    route: "/g/:id/f/:fixtureId/timeline",
    shows:
      "One fixture's history as its organiser sees it (M46, narrowed by M47): " +
      "plain-English entries newest first, with 'Automatically' where the app " +
      "acted on its own and a name where somebody did.",
    path: (w) => `/g/${w.gameId}/f/${w.fixtureId}/timeline`,
    persona: "organiser",
  },
  {
    id: "payments",
    chapter: "05-running-your-squad",
    title: "Keeping track of payments",
    route: "/g/:id/payments",
    shows: "Everyone's balance in one game, biggest debt first, with the cost per player underneath.",
    path: (w) => `/g/${w.gameId}/payments`,
    persona: "organiser",
  },
  {
    id: "past-fixtures",
    chapter: "07-your-own-fixtures",
    title: "Games you've already played",
    route: "/g/:id/fixtures",
    shows:
      "A game's past fixtures as a player who was in them sees it: one row per " +
      "game played, most recent first, each with its score and a link to that " +
      "fixture in full.",
    path: (w) => `/g/${w.gameId}/fixtures`,
    // Signed in, because this list is the played fixtures the *viewer* was
    // in, so a session is what decides what it holds.
    persona: "player",
    signInAs: (w) => w.seasonPlayerEmail,
  },
  {
    id: "your-record",
    chapter: "07-your-own-fixtures",
    title: "Your record",
    route: "/app",
    shows:
      "Your record on a player's fixtures page: one game, five played, two won, " +
      "two lost, none drawn, and one in the NR column with the line explaining it.",
    path: () => "/app",
    persona: "player",
    signInAs: (w) => w.seasonPlayerEmail,
    element: 'h2:has-text("Your record")',
    through: "p.record-note",
  },
  {
    id: "standings",
    chapter: "07-your-own-fixtures",
    title: "The squad's league table",
    route: "/g/:id",
    shows:
      "Standings on a game's page as a phone shows them: thirteen players ranked " +
      "by points, with position, name, P, GD, Win% and Pts, the viewer's own row " +
      "highlighted mid-table, and the note on how the table is worked out.",
    path: (w) => `/g/${w.gameId}`,
    persona: "player",
    signInAs: (w) => w.seasonPlayerEmail,
    element: 'h2:has-text("Standings")',
    through: "p.league-note",
  },
  {
    id: "passkeys",
    chapter: "07-your-own-fixtures",
    title: "Signing in faster",
    route: "/app/passkeys",
    shows: "Where a player adds a passkey so they do not need an emailed link.",
    path: () => "/app/passkeys",
    persona: "organiser",
  },
  {
    id: "account",
    chapter: "07-your-own-fixtures",
    title: "Your account",
    route: "/app/account",
    shows:
      "A player's own account page: their name in an editable field, then a " +
      "Signing in section reading out their email address under a small caption, " +
      "a link to manage passkeys, their last fixtures across every game most " +
      "recent first, a section offering to install the app, and a Notifications " +
      "section listing their registered devices.",
    path: () => "/app/account",
    persona: "organiser",
  },
  {
    id: "offline",
    chapter: "07-your-own-fixtures",
    title: "No connection",
    route: "/offline",
    shows:
      "What the installed app shows if you open it with no signal: a short " +
      "explanation and nothing that pretends to be live.",
    path: () => "/offline",
    persona: "anonymous",
  },
];
