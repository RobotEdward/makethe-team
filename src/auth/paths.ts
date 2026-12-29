/**
 * Every path the authenticated part of the site is reached at, in one place.
 *
 * Its own module, rather than living beside the middleware that redirects to
 * them, so that the views can name a form's `action` and the routes can name
 * their own registration without either importing the other. A constants file
 * has no imports and no behaviour, so nothing here can participate in an
 * import cycle.
 *
 * Re-exported from `src/auth/session.ts`, which is where callers looking for
 * "where does the guard send me" naturally read first.
 */

/**
 * Where the guards send someone who needs to sign in. One constant so the
 * guards and the page cannot disagree about the path — `src/routes/signin.ts`
 * registers itself from this value rather than restating it.
 */
/**
 * `/privacy` (M7c). Public — no session, no token: somebody deciding whether
 * to hand over an email address has to be able to read it before they type
 * one, and somebody who never signs up at all still has the right to read it.
 */
export const PRIVACY_PATH = "/privacy";

export const SIGN_IN_PATH = "/sign-in";

/**
 * Everything the sign-in flow serves, as a mount prefix.
 *
 * `sessionMiddleware` is mounted here as well as on `AUTHENTICATED_PREFIX` —
 * the second mount that `sessionMiddleware`'s own doc comment anticipates.
 * `/sign-in` must bounce an already-signed-in visitor to the dashboard, and
 * `/sign-in/complete` runs behind `requireSession`, so both need a resolved
 * session while sitting outside `/app/*`. Hono's `/x/*` matches bare `/x`
 * too, so this one prefix covers the page and its children.
 */
export const SIGN_IN_PREFIX = `${SIGN_IN_PATH}/*`;

/**
 * Where Better Auth's magic-link verification is told to land (its
 * `callbackURL`). Signing in mints the session; *this* page is where the
 * session gets connected to a domain Player, and where the refusals that
 * connection can produce are explained.
 */
export const SIGN_IN_COMPLETE_PATH = `${SIGN_IN_PATH}/complete`;

/**
 * Where the sign-out form posts. `POST` only, and never a `GET` alias: a `GET`
 * sign-out is triggerable by any `<img>` tag or link prefetcher on any page in
 * the world.
 */
export const SIGN_OUT_PATH = "/sign-out";

/**
 * Where a signed-in person with a Player belongs. Nothing serves it yet — the
 * dashboard is the next task — but every success path in the sign-in flow
 * already points here, so it is one constant rather than a literal in four
 * places.
 */
export const DASHBOARD_PATH = "/app";

/**
 * Where every route that needs a signed-in person lives (the dashboard and
 * everything under it). `sessionMiddleware` is mounted on exactly this prefix
 * in `src/app.ts` — see the note on the middleware for why it is scoped rather
 * than global — so a route added outside it gets no session at all.
 */
export const AUTHENTICATED_PREFIX = `${DASHBOARD_PATH}/*`;

/**
 * Where a signed-in player manages their passkeys (M5 Task 8).
 *
 * Under `DASHBOARD_PATH` on purpose, and not a page of its own outside it:
 * adding a passkey is only ever done by someone already signed in, so it must
 * sit behind the session mount and the `private, no-store` cache header that
 * `AUTHENTICATED_PREFIX` carries. There is deliberately no passkey page
 * reachable while signed out — a passkey-first registration path would turn a
 * lost authenticator into a lost account.
 */
export const PASSKEYS_PATH = `${DASHBOARD_PATH}/passkeys`;

/**
 * Where a signed-in player erases themselves (BR-34, M7b).
 *
 * Under `DASHBOARD_PATH` so it sits behind the session mount and the
 * `private, no-store` header `AUTHENTICATED_PREFIX` carries. There is
 * deliberately no token-reached equivalent: leaving one game works from an
 * emailed link (M7a), but erasure is global and irreversible, and BR-25 draws
 * the line at cross-game actions needing a session.
 */
export const DELETE_ACCOUNT_PATH = `${DASHBOARD_PATH}/delete`;
export const DELETE_ACCOUNT_CANCEL_PATH = `${DELETE_ACCOUNT_PATH}/cancel`;

/**
 * Where a player sees and edits their own record (M11).
 *
 * Under `DASHBOARD_PATH` so it sits behind the session mount and the
 * `private, no-store` header `AUTHENTICATED_PREFIX` carries — this page
 * renders an email address and a fixture history, and neither belongs in a
 * shared cache.
 *
 * **No player id in the path, and that is the entitlement design.** The
 * subject is always `c.get("player")`, so unlike `memberDetailPath` below
 * there is no id here for a handler to forget to check or for a stranger to
 * probe.
 */
export const ACCOUNT_PATH = `${DASHBOARD_PATH}/account`;

/**
 * The operator's allow-list screen (M16).
 *
 * Under `DASHBOARD_PATH` so it sits behind the session mount and the
 * `private, no-store` header `AUTHENTICATED_PREFIX` carries — it lists other
 * people's email addresses. Who may *see* it is not decided here or by any
 * middleware: each handler re-asks `user.is_admin` and answers 404 (not 403)
 * on refusal, so the URL does not confirm the screen exists (TR-18).
 *
 * Add and remove are POSTs of their own rather than one endpoint with a mode
 * field: a mode field is a parser, and a parser in a handler is a place for a
 * fifth mode to hide. The removed address travels in the form body, not the
 * path — an email in a URL needs encoding both ways and lands in access logs.
 */
export const ADMIN_ALLOWLIST_PATH = `${DASHBOARD_PATH}/admin/allowlist`;
export const ADMIN_ALLOWLIST_ADD_PATH = `${ADMIN_ALLOWLIST_PATH}/add`;
export const ADMIN_ALLOWLIST_REMOVE_PATH = `${ADMIN_ALLOWLIST_PATH}/remove`;
/** The open-sign-ups switch on the allow-list screen (M30). */
export const ADMIN_SIGNUP_MODE_PATH = `${ADMIN_ALLOWLIST_PATH}/mode`;

/**
 * The admin index (M17): the page the header's Admin link opens, linking out
 * to the allow list and the two diagnostic screens below. Same TR-18 posture
 * as the allow list — every handler re-asks `user.is_admin`, refusal is 404.
 *
 * The doctor's check is a POST that renders its verdict directly rather than
 * a GET with a query parameter: the address under diagnosis is somebody's
 * email (often a stranger's), and a query string puts it in access logs and
 * browser history.
 */
export const ADMIN_PATH = `${DASHBOARD_PATH}/admin`;
export const ADMIN_SIGNIN_DOCTOR_PATH = `${ADMIN_PATH}/sign-in`;
export const ADMIN_SIGNIN_CHECK_PATH = `${ADMIN_SIGNIN_DOCTOR_PATH}/check`;
export const ADMIN_DELIVERY_PATH = `${ADMIN_PATH}/delivery`;

/**
 * The usage screen (M32): how much the product is being used and whether it
 * is working. A `GET` and nothing else — the page only counts rows, so there
 * is no state for a form to change and no origin check to get wrong.
 */
export const ADMIN_USAGE_PATH = `${ADMIN_PATH}/usage`;

/**
 * The administrator's global notification grid (M37): which automated
 * messages may go out at all, by email and by push, across every game.
 */
export const ADMIN_NOTIFICATIONS_PATH = `${ADMIN_PATH}/notifications`;
export const ADMIN_NOTIFICATIONS_SET_PATH = `${ADMIN_NOTIFICATIONS_PATH}/set`;

/**
 * Better Auth's own mount point: every endpoint it owns (`/sign-in/magic-link`,
 * `/magic-link/verify`, `/sign-out`, …) hangs off this. It is the framework's
 * default `basePath`, restated here because this project's own code builds
 * internal requests against it.
 */
export const AUTH_API_PREFIX = "/api/auth";

/** Owner-facing game management. Mounted behind the session middleware. */
export const GAMES_PREFIX = "/g/*";
export const NEW_GAME_PATH = "/g/new";

export function gamePath(gameId: string): string {
  return `/g/${gameId}`;
}

export function gameEditPath(gameId: string): string {
  return `/g/${gameId}/edit`;
}

/**
 * The organiser's preview flag (M61): the same two pages, read as an ordinary
 * member reads them.
 *
 * A query flag rather than a path of its own, because there is no second page
 * to reach — `GET /g/:id` and `GET /g/:id/f/:fixtureId` already branch owner
 * against member, and this only decides which branch an organiser takes. The
 * key lives here so the two links, the two handlers and their tests cannot
 * spell it differently.
 *
 * It never widens: both handlers read it *after* entitlement, and it can only
 * move a viewer from the wider page to the narrower one.
 */
export const AS_PLAYER_QUERY = "as";
export const AS_PLAYER_VALUE = "player";

export function gameAsPlayerPath(gameId: string): string {
  return `${gamePath(gameId)}?${AS_PLAYER_QUERY}=${AS_PLAYER_VALUE}`;
}

/**
 * Archiving a game (M41): `GET` is the confirmation, `POST` does it.
 * Unarchive is `POST`-only from the game page's banner. Both are exempt from
 * the archived-game guard by name — see `src/routes/archived-guard.ts`.
 */
export function gameArchivePath(gameId: string): string {
  return `/g/${gameId}/archive`;
}

/**
 * The confirmation page for replacing a game's invite link, and the target its
 * form posts to (M52).
 *
 * One path for both, like `/g/:id/archive`: the `GET` asks and the `POST`
 * acts, so a prefetch or a mis-tap can only ever render the question.
 */
export function gameInviteRotatePath(gameId: string): string {
  return `/g/${gameId}/invite/rotate`;
}

export function gameUnarchivePath(gameId: string): string {
  return `/g/${gameId}/unarchive`;
}

/**
 * The owner's invite-order editor and its two mutating routes (M34, BR-38).
 *
 * Under `/g/:id` like the rest of game management, so the same session mount
 * and the same owner entitlement check cover them with no new plumbing.
 */
export function inviteOrderPath(gameId: string): string {
  return `/g/${gameId}/invites`;
}

export function inviteTierPath(gameId: string): string {
  return `/g/${gameId}/invites/tier`;
}

/**
 * Takes the tier id in the path, and the handler scopes its lookup by game id
 * as well — so a tier id belonging to another Game can neither be probed nor
 * deleted through this route (TR-18), which is the one invariant SQLite cannot
 * express for `memberships.invite_tier_id`.
 */
export function inviteTierDeletePath(gameId: string, tierId: string): string {
  return `/g/${gameId}/invites/tier/${tierId}/delete`;
}

/** One fixture's history, for its organiser (M46). */
export function fixtureTimelinePath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/timeline`;
}

/**
 * Calling one fixture off from the organiser's own page (M71). The signed
 * `/cancel/:token` link does the same thing for an organiser with no session.
 */
export function cancelFixturePath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/cancel`;
}

/** The owner's "open it now" button on a scheduled fixture (M46, BR-11). */
export function openFixturePath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/open`;
}

/**
 * The owner's "invite now" button on one player's squad row (M46).
 *
 * Distinct from `inviteNextPath`, which releases a whole tier: this stamps
 * exactly the named player and leaves their tier held.
 */
export function inviteMemberPath(gameId: string, fixtureId: string, playerId: string): string {
  return `/g/${gameId}/f/${fixtureId}/invite/player/${playerId}`;
}

/** The owner's "invite the next group now" button on a fixture (M34). */
export function inviteNextPath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/invite/next`;
}

/**
 * The public invite link. Outside every authenticated prefix — a visitor
 * holding one has no session and must not need one (BR-26, §1.6 "Visitor").
 */
export function joinPath(token: string): string {
  return `/j/${token}`;
}

/** M39: the confirmation link in an N-14 email. Public, token-bearing, rate-limited like `/j/*`. */
export const JOIN_CONFIRM_PREFIX = "/join/*";
export function joinConfirmPath(jtoken: string): string {
  return `/join/${encodeURIComponent(jtoken)}`;
}

/**
 * The two squad-management controls on a game's own page (J6a).
 *
 * Both take the *player* id rather than the membership id: the owner page
 * already lists players, and a membership id is an internal identifier that
 * would have to be plumbed through the view for no gain. Both handlers scope
 * the lookup by game id as well, so a player id in the path can neither be
 * probed nor used against another squad (TR-18).
 */
export function memberRolePath(gameId: string, playerId: string): string {
  return `/g/${gameId}/squad/${playerId}/role`;
}

export function memberRemovePath(gameId: string, playerId: string): string {
  return `/g/${gameId}/squad/${playerId}/remove`;
}

/**
 * One squad member as their organiser sees them (M11).
 *
 * Takes the *player* id like its two siblings above, and is entitled the same
 * way: `loadSquadTarget` in `src/routes/games.ts` scopes the lookup by game id
 * as well, so a player id here can neither be probed nor used against another
 * squad (TR-18).
 */
export function memberDetailPath(gameId: string, playerId: string): string {
  return `/g/${gameId}/squad/${playerId}`;
}

/**
 * One fixture of a game.
 *
 * **Not owner-only since M25.** The route dispatches by role, as `/g/:id`
 * does: an active owner gets the management page, an active squad member gets
 * their own read-mostly view, and anyone else gets a 404. It was
 * `ownerFixturePath` until then, which is why some surviving code comments —
 * `src/sweep/attention.ts`'s, for one — still call this the owner's fixture
 * page.
 *
 * `/f/` rather than `/fixtures/` to keep a link that lands in a group chat
 * short; nested under the game because the entitlement check is the game's,
 * and a fixture id alone would invite a route that forgets to scope it.
 */
export function fixturePath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}`;
}

/** The fixture page read as an ordinary member reads it — see `gameAsPlayerPath`. */
export function fixtureAsPlayerPath(gameId: string, fixtureId: string): string {
  return `${fixturePath(gameId, fixtureId)}?${AS_PLAYER_QUERY}=${AS_PLAYER_VALUE}`;
}

/**
 * Where a signed-in member's answer to one fixture is posted (M52).
 *
 * Fixture-scoped rather than the dashboard's shape — that route carries the
 * fixture in a hidden field and redirects to the dashboard, which would bounce
 * a player out of the game page they answered from. The id is in the path
 * here, so the handler re-derives entitlement from it (TR-18) with nothing in
 * the form to disagree with.
 */
export function fixtureAnswerPath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/answer`;
}

/**
 * A game's past fixtures (M27) — everything before now, most recent first.
 *
 * One path for both roles, dispatching the way `/g/:id` itself does: an
 * organiser sees every fixture including the cancelled ones, an active squad
 * member sees the played fixtures they were in, and anyone else gets a 404.
 * Two paths would mean two entitlement checks to keep in step, and the second
 * one is the one that gets forgotten.
 *
 * `/fixtures` rather than `/past`: the organiser's list is not only "past" in
 * the colloquial sense — it carries cancelled fixtures too — and the word
 * that fits both is the one the rows already are.
 */
export function gamePastFixturesPath(gameId: string): string {
  return `/g/${gameId}/fixtures`;
}

/** Who owes what in one game (M70). Organiser only, like everything below it. */
export function paymentsPath(gameId: string): string {
  return `/g/${gameId}/payments`;
}

/** The one-time setup. Its GET previews and writes nothing; its POST starts tracking. */
export function paymentsSetupPath(gameId: string): string {
  return `${paymentsPath(gameId)}/setup`;
}

export function paymentsPricePath(gameId: string): string {
  return `${paymentsPath(gameId)}/price`;
}

/** Under `player/` so an id can never be read as `setup` or `price`. */
export function playerPaymentsPath(gameId: string, playerId: string): string {
  return `${paymentsPath(gameId)}/player/${playerId}`;
}

export type PlayerPaymentAction = "payment" | "correction" | "no-charge" | "reverse";

export function playerPaymentActionPath(gameId: string, playerId: string, action: PlayerPaymentAction): string {
  return `${playerPaymentsPath(gameId, playerId)}/${action}`;
}

/** "Paid £5" and "No charge" on the fixture page, on the night. */
export function fixturePaymentsPath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/payments`;
}

/** Where a result claim posts (BR-37). Values, never a candidate id. */
export function resultPath(gameId: string, fixtureId: string): string {
  return `${fixturePath(gameId, fixtureId)}/result`;
}

/** Where a player-of-the-match vote posts (M68). */
export function potmPath(gameId: string, fixtureId: string): string {
  return `${fixturePath(gameId, fixtureId)}/potm`;
}

/** Where "withdraw my answer" posts (BR-37). */
export function resultClearPath(gameId: string, fixtureId: string): string {
  return `${fixturePath(gameId, fixtureId)}/result/clear`;
}

/**
 * Where the team picker's Save posts (BR-35 §4).
 *
 * One path for the whole pick rather than one per player: the picker is a
 * single form whose rows are radio groups, so an organiser working with
 * JavaScript off saves every side in one submission. A per-player endpoint
 * would need a button per row and would let a half-applied pick exist between
 * two requests — exactly the state the save/publish instants on `fixtures` are
 * meant to make unambiguous.
 */
export function ownerTeamsPath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/teams`;
}

/**
 * Where the team picker's Publish posts (BR-35 §4).
 *
 * A sibling of `ownerTeamsPath` rather than a flag on it, because the two are
 * different acts with different consequences: saving is private and reversible,
 * publishing sets `teams_published_at` and emails the whole squad. A shared
 * endpoint distinguished by a submit button's value would make an accidental
 * announcement one stray `name="intent"` away, and would give the two no way
 * to differ in what they refuse — a partial pick saves happily and must never
 * publish.
 */
export function ownerTeamsPublishPath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/teams/publish`;
}

/**
 * The standalone team-picker page (M29).
 *
 * Deliberately the same path as `ownerTeamsPath`, one method up: a `GET` of
 * "the teams" is the page you pick them on, and a `POST` is the pick. A
 * second path such as `/teams/pick` would give the feature two URLs meaning
 * one thing, and the picker page's own form would post to a sibling of the
 * page rather than to the page — which is the shape every refusal re-render
 * in this file has to reason about.
 *
 * The organiser reaches the picker inline on their fixture page and has no
 * need of this, but is not barred from it: one page fewer to keep in step
 * than a version only non-owners could load.
 */
export function pickerPagePath(gameId: string, fixtureId: string): string {
  return ownerTeamsPath(gameId, fixtureId);
}

/** Where the organiser's "who picks the teams?" control posts (M29). */
export function pickerModePath(gameId: string, fixtureId: string): string {
  return `${fixturePath(gameId, fixtureId)}/picker`;
}

/** Where an owner's mark-in/mark-out for one player posts (J6b §4). */
export function ownerResponsePath(gameId: string, fixtureId: string, playerId: string): string {
  return `/g/${gameId}/f/${fixtureId}/response/${playerId}`;
}

/** Where the add-a-guest form posts (J6b §5). */
export function ownerGuestPath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/guest`;
}

/**
 * Where a signed-in player leaves a game from their own account, as opposed
 * to from an emailed token (M7a Task 4). Under `DASHBOARD_PATH` so it sits
 * behind the session mount and its `private, no-store` header.
 */
export function leaveOtherGamePath(gameId: string): string {
  return `${DASHBOARD_PATH}/games/${gameId}/leave`;
}

/**
 * Where the player's own auto-decline switch posts (M28). Under `/g/:id`
 * rather than the dashboard: the panel is rendered on this game's pages, and
 * `gamesRoutes` is where the membership entitlement check for them already
 * lives.
 */
export function gameMutePath(gameId: string): string {
  return `/g/${gameId}/mute`;
}

export function gameUnmutePath(gameId: string): string {
  return `/g/${gameId}/unmute`;
}

/**
 * The same two switches for a reader holding an emailed fixture link and no
 * session, hung off the response token that already authorises `/r/:token`.
 */
export function tokenMutePath(token: string): string {
  return `/r/${encodeURIComponent(token)}/mute`;
}

export function tokenUnmutePath(token: string): string {
  return `/r/${encodeURIComponent(token)}/unmute`;
}

/**
 * The add-a-guest page (M52) — a GET that renders the form the organiser's
 * fixture page used to carry inline.
 *
 * A different path from `ownerGuestPath`, which the form still posts to: the
 * page asks and the existing POST acts, so nothing about the write changed.
 */
export function addGuestPath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/guest/add`;
}

/** Where removing a guest posts (J6b §5). */
export function ownerGuestRemovePath(gameId: string, fixtureId: string, playerId: string): string {
  return `/g/${gameId}/f/${fixtureId}/guest/${playerId}/remove`;
}

/**
 * The game-scoped quick-message compose page (M15 spec §2): a message to
 * everyone in the squad, resolved from `memberships` rather than any one
 * fixture's responses.
 */
export function gameMessagePath(gameId: string): string {
  return `/g/${gameId}/message`;
}

/**
 * The fixture-scoped quick-message compose page (M15 spec §2), offering the
 * four response-derived audiences. A sibling of `fixturePath` rather
 * than a query parameter on it, so the two scopes have distinct, bookmarkable
 * URLs and the route registration can entitle each the same way the rest of
 * this file's fixture-scoped paths do.
 */
export function fixtureMessagePath(gameId: string, fixtureId: string): string {
  return `/g/${gameId}/f/${fixtureId}/message`;
}

/**
 * The web app manifest (M13). Served to everyone, unauthenticated: the
 * browser fetches it on first visit, long before any session exists.
 */
export const MANIFEST_PATH = "/manifest.webmanifest";

/** The service worker. Must be served from the root to control every page. */
export const SERVICE_WORKER_PATH = "/sw.js";

/** The one page the service worker caches (M13, spec §8). */
export const OFFLINE_PATH = "/offline";

export const ICON_192_PATH = "/icon-192.png";
export const ICON_512_PATH = "/icon-512.png";

/**
 * iOS ignores the manifest's icon list completely and reads only
 * `<link rel="apple-touch-icon">`. This path exists for that link alone.
 */
export const APPLE_TOUCH_ICON_PATH = "/apple-touch-icon.png";

/**
 * Register a device for push (M14, spec §4).
 *
 * Under `DASHBOARD_PATH` so it sits behind the session mount — but unlike
 * every other route on that prefix, a session is not the only proof this
 * route accepts. A **valid response token** is deliberately sufficient too:
 * the token already authorises setting that player's availability, and most
 * players never sign in at all, so confining push to the signed-in minority
 * would be most of the reason not to build it. `src/routes/push.ts` reads
 * the player id from whichever of the two proofs was presented — session or
 * token — and never from the request body.
 */
export const PUSH_SUBSCRIBE_PATH = `${DASHBOARD_PATH}/push/subscribe`;

/**
 * Remove a registered device (M14, spec §4). A sibling of
 * `PUSH_SUBSCRIBE_PATH`, accepting the same two proofs for the same reason —
 * a device registered via a forwarded token must also be removable by
 * whoever is holding that token, not only by someone who has since signed
 * in.
 *
 * **This is safe only because an endpoint value is never disclosed to a
 * token-authenticated caller.** Removal is keyed on the exact endpoint
 * string; endpoints are high-entropy push-service URLs a caller cannot
 * guess, and the only place the product shows one is the session-gated
 * device list on `/app/account`. A page that ever renders or returns an
 * endpoint to a token-authenticated caller turns this route into a
 * silent-disable primitive for anyone holding that token — see the doc
 * comment on the handler in `src/routes/push.ts` before building one.
 */
export const PUSH_UNSUBSCRIBE_PATH = `${DASHBOARD_PATH}/push/unsubscribe`;

/**
 * Send a test notification to one of the caller's own devices. **Session
 * only** — unlike its two siblings above, a response token is *not*
 * accepted: the button lives on the session-gated device list, its form
 * carries an endpoint, and widening this to token holders would hand anyone
 * with a forwarded link a way to make a stranger's phone buzz on demand.
 * Scoped by player id *and* endpoint in the send, like the unsubscribe
 * delete, so it cannot be used to probe whether an endpoint exists.
 */
export const PUSH_TEST_PATH = `${DASHBOARD_PATH}/push/test`;

/**
 * Dismisses the dashboard's "Get set up" onboarding card (M19). Session only,
 * origin-checked, no token form: the card exists only on the session-gated
 * dashboard, and dismissal writes to the signed-in player's own row — there is
 * nothing for a token holder to legitimately do here.
 */
export const ONBOARDING_DISMISS_PATH = `${DASHBOARD_PATH}/onboarding/dismiss`;

/**
 * The presence ping (M33). Every session-bearing page posts here once per
 * browser tab, saying whether it is running as an installed app.
 *
 * Session only, origin-checked, and no token form — unlike its neighbour
 * `PUSH_SUBSCRIBE_PATH`, which accepts a response token because most players
 * never sign in. What this route writes is `players.last_seen_at`, a column
 * the organiser's squad list reads as "this person is still around", and a
 * token in a forwarded email must not be able to say that about somebody
 * else. A player with no session is not seen here; their answers speak for
 * them instead (see `squadSignals` in `src/domain/presence.ts`).
 *
 * Answers 204 to everything, including an anonymous caller: the page pings
 * without knowing whether its session is still good, and a 401 on a beacon
 * would be a console error on a page that is working perfectly.
 */
export const PRESENCE_PATH = `${DASHBOARD_PATH}/presence`;
