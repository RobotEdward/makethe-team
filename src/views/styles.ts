import { STYLES } from "./layout.js";

/**
 * Every page-specific inline `<style>` block this app can emit, in one place.
 *
 * `layout()`'s shared primitives (tokens, body, typography, buttons) live in
 * `STYLES` in `src/views/layout.ts` and go on every page. Everything a
 * *particular* page needs beyond that belongs in this file as its own named
 * export, added to `PAGE_STYLE_BLOCKS` below — never written as an inline
 * template literal at a `layout()` call site. `layout()`'s `pageStyles`
 * parameter is typed as `PageStyleBlock`, the union of exactly the blocks
 * listed in `PAGE_STYLE_BLOCKS`, so a block that exists but was never added
 * to the array fails to *compile* at the call site rather than silently
 * shipping.
 *
 * That compile failure is not decoration. The sibling M4 branch (unmerged as
 * of this file) adds a Content-Security-Policy whose `style-src` allows
 * inline styles by SHA-256 hash of their exact text — computed at runtime
 * from exported style constants, never pasted, so the header can't go stale
 * — with no `'unsafe-inline'` and no `'unsafe-hashes'`. Once merged,
 * `src/security/csp.ts` must hash every entry of `STYLE_BLOCKS` below (which
 * is `STYLES` plus every member of `PAGE_STYLE_BLOCKS`) rather than the two
 * hardcoded imports it has today, so a future block only has to be added
 * here to be covered automatically. A page-specific `<style>` block that is
 * not in this enumeration is invisible to that hashing: the browser drops
 * it, the page's CSS silently vanishes, and no fetch-level test — which
 * never runs a CSP engine — will fail. The type constraint above is what
 * turns "silently vanishes" into "does not compile".
 */

/**
 * The single-fixture page's display of a game — venue, kickoff time, status
 * badge, the capacity bar, the viewer's own headline, the read-only notice, and
 * the two response buttons' layout. Also used by the dashboard (J7, BR-25),
 * which renders one of these per fixture using the *same* renderers
 * (`renderStatusLine`, `viewerHeadlineOpen` in `src/views/fixture.ts`) as the
 * single-fixture page, so it needs the identical CSS rather than a
 * second copy that could drift from it.
 */
export const FIXTURE_STYLES_CSS = `
  /* The reset zeroes p margins, so without this the offer sits flush under
     the mute disclosure and reads as part of it (M63). */
  .sign-in-offer { margin-top: var(--s-4); font-size: var(--t-support); }
  .fixture-index {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--s-0) var(--s-2);
    margin: var(--s-3) 0 var(--s-4); padding: var(--s-2) 0;
    border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
    font-size: var(--t-support);
  }
  .fixture-index-label { color: var(--mut); font-weight: 600; font-size: var(--t-support); }
  .fixture-index a { font-weight: 700; }
  .fixture-section { scroll-margin-top: 1rem; }
  .fixture-section > h2 { scroll-margin-top: 1rem; }
  .venue, .kickoff { font-size: var(--t-body); }
  .kickoff { margin-bottom: var(--s-2); }

  .status-badge {
    display: inline-block; margin-top: var(--s-1);
    padding: var(--s-0) var(--s-2); border-radius: var(--r-pill); border: 1px solid var(--line);
    font-weight: 600; font-size: var(--t-support); color: var(--fg);
  }
  /* Every badge is a tint; none is solid (M67), so the viewer's own answer
     above it is always the heaviest thing on the card. */
  .status-badge.status-confirmed { border: none; background: var(--ok-bg); color: var(--ok-fg); }
  /* Amber, not the success pair. This wore --ok-bg/--ok-fg until M52 — byte
     for byte the same as .status-open below — so the badge meaning "this
     fixture may not happen, and it is your job to fix it" was indistinguishable
     from the healthy one on four pages. test/views/status-palette.test.ts
     enumerates every badge and the family it may draw on. */
  .status-badge.status-short { border: none; background: var(--warn-bg); color: var(--warn); }
  .status-badge.status-cancelled { border: none; background: var(--danger-bg); color: var(--danger); }
  /* Called off (M71). First thing under the page heading, full width, because
     the badge alone was easy to miss. The reason is free text an organiser
     typed: keep their line breaks, and break a long URL rather than let it
     widen the page. */
  .cancelled-banner {
    margin: var(--s-3) 0; padding: var(--s-3); border-radius: var(--r-card);
    background: var(--danger-bg); color: var(--danger); text-align: left;
  }
  .cancelled-title { font-weight: 700; font-size: var(--t-lead); line-height: 1.3; color: var(--danger); }
  .cancelled-reason { margin-top: var(--s-1); color: var(--fg); white-space: pre-line; overflow-wrap: anywhere; }
  .button.call-off { background: var(--danger-bg); color: var(--danger); }
  .status-badge.status-open { border: none; background: var(--field); color: var(--fg); }
  .status-badge.status-played, .status-badge.status-scheduled { border: none; background: var(--field); color: var(--mut); }
  /* The headcount as a proportion rather than a countdown (M12 §3.1): a bar
     whose fill is who is there, with the numbers under it so nothing is lost
     when the CSS does not load. */
  .capacity { margin-top: var(--s-1); }
  /* A recessed groove, not a solid bar in the section-rule grey. At 0 of 14
     the fill has no width, so the track was the only mark on screen and it
     read as full -- two of the M52 design reviewers said so independently, and
     it sits exactly where a player checks whether there is still a place. */
  .capacity .track {
    height: 6px; border-radius: var(--r-pill); overflow: hidden;
    background: var(--field); box-shadow: inset 0 0 0 1px var(--line);
  }
  .capacity .fill { display: block; height: 100%; background: var(--ok); }
  .capacity .fill.short { background: var(--wait); }
  .capacity .spots { margin-top: var(--s-0); font-size: var(--t-support); color: var(--mut); }
  .capacity .count { font-variant-numeric: tabular-nums; }

  /* The width is a class, never a style attribute. style-src is hashes plus
     one font origin and no unsafe-hashes, so a style attribute cannot be
     authorised by a hash: the browser would drop it, the bar would render at
     zero width, and no fetch-level test — none of which run a CSP engine —
     would notice. Generated rather than typed so these twenty-one rules
     cannot drift from the twenty-one 5% steps the renderer can emit. */
${Array.from({ length: 21 }, (_, i) => `  .capacity .fill.w-${i * 5} { width: ${i * 5}%; }`).join("\n")}

  /* The answer block (M20 B7): the viewer's own state — headline, controls or
     the closed-page sentence, and the pre-tap warning — in one card, so it is
     read once rather than picked out of a run of fixture facts. Each tint
     follows the state class, so a colour change never needs a markup change:
     waiting is amber, going is the settled green, closed is the quiet field
     grey, and open and declined keep the plain raised card. */
  .answer {
    margin: var(--s-3) 0; padding: var(--s-3) var(--s-3);
    border-radius: var(--r-card); background: var(--card-raised);
  }
  .answer .viewer-headline { margin-top: 0; }
  .answer .responses { margin-top: var(--s-3); }
  /* The block is never tinted by state (M67): the headline and the chosen
     button carry it, and a green or peach card competed with them. */
  /* The closed block is already the card, so the notice inside it drops the
     second panel it would otherwise draw. */
  .answer.answer-closed .read-only { margin-top: 0; padding: 0; background: none; }

  .viewer-headline { margin-top: var(--s-4); color: var(--fg); font-family: inherit; font-weight: 700; font-size: var(--t-lead); line-height: 1.3; }

  .read-only {
    margin-top: var(--s-3); padding: var(--s-2) var(--s-3); border-radius: var(--r-card);
    border: none; background: var(--card-raised); color: var(--mut); font-size: var(--t-body); text-align: left;
  }


  /* Two big, unmistakable tap targets: stacked on a phone, side by side once
     there is room for both without cramping. */
  .responses {
    display: flex; flex-direction: column; gap: var(--s-2);
    margin: var(--s-4) 0 var(--s-1);
  }
  @media (min-width: 30rem) {
    .responses { flex-direction: row; }
  }

  /* One selected state across the product (M67): whatever the viewer chose is
     the dark fill, whatever they did not sits on the field. The accent fill is
     kept for the single committing action, which before an answer is the
     expected "I'm in" -- so unanswered (accent) and answered (dark) never look
     alike. The tick, the cross and the waiting label still carry each state
     without colour. */
  .button.expected { background: var(--accent); color: var(--accent-fg); }
  .button.chosen-in, .button.chosen-waiting, .button.chosen-out {
    background: var(--fg); color: var(--card-raised);
  }
  /* The "keep my answer" link in the change guard: a real button-sized
     target, but visibly the lesser of the two, so the emphasised confirm is
     the only thing that reads as an action. An anchor, so it can be a GET. */
  .button.quiet {
    background: transparent; color: var(--mut); font-weight: 500;
    box-shadow: inset 0 0 0 1px var(--line);
  }
  .change-guard { margin: var(--s-1) 0 0; font-size: var(--t-body); color: var(--fg); }

  /* The one line a player must not be able to miss: which side they are on
     (BR-35 §5). Given the accent colour and the weight the response headline
     uses, because it is the same kind of statement — what is true of you —
     and it has to survive being read next to two full line-ups.

     In this block and not TEAM_PICKER_CSS, where it lived until M56. That
     block is the picker's, and two pages that render this sentence — the
     player's own fixture page and the dashboard's cards — do not load it, so
     the line they were told they could not miss was rendering as an unstyled
     paragraph. Every page that renders it loads this block. */
  .your-side { margin: var(--s-3) 0 var(--s-1); font-size: var(--t-lead); font-weight: 700; color: var(--fg); }

  .full-warning { margin: var(--s-1) 0 0; font-size: var(--t-support); color: var(--mut); }
`;

/**
 * The squad list at the bottom of the single-fixture page. Not shared with
 * the dashboard: BR-25 keeps the dashboard to the viewer's own commitments
 * and it never renders another player's row at all (see `DashboardRow` in
 * `src/views/dashboard.ts`), so there is no list here for this CSS to style.
 *
 * "Squad" is the sanctioned domain term (see `SquadMember` in
 * `src/db/queries.ts`). This block used to be named `.roster` purely to keep
 * the word "squad" off the holding page, back when this whole stylesheet was
 * inlined into every page including that one — a workaround, not a naming
 * choice. Now that the holding page only ever receives `STYLES` from
 * `layout.ts` and none of the page-specific blocks below, that leak is gone
 * and the class is named for what it is again.
 */
export const SQUAD_STYLES_CSS = `
  .squad {
    list-style: none; margin: 0; padding: 0; text-align: left;
    border-top: 1px solid var(--line);
  }
  /* Rows: the organiser's fixture page only (still a ul.squad). The player's
     page groups into chips below — the organiser is acting on individuals, not
     scanning — and its own squad wrapper is a div, not a ul, precisely so a
     bare ".squad li" cannot also select a chip: a chip is an li too
     (li.chip inside ul.chips inside div.squad), and would otherwise inherit
     this row's flex/justify-content/border layout. Scoped to ul.squad > li so
     only the organiser's rows are ever selected. */
  ul.squad > li {
    display: flex; align-items: baseline; justify-content: space-between; gap: var(--s-3);
    padding: var(--s-1) 0; border-bottom: 1px solid var(--line);
  }
  .squad .name { color: var(--fg); }
  .squad .status { font-size: var(--t-support); color: var(--mut); white-space: nowrap; }
  .squad .status-in { color: var(--fg); font-weight: 600; }
  .squad .status-waitlisted { color: var(--warn); font-weight: 600; }
  .squad .set-by { display: block; font-size: var(--t-support); color: var(--mut); }

  /* Chips: the player's fixture page (M10 §3.5). */
  .squad-group { margin: 0 0 var(--s-3); }
  .group-head { display: flex; align-items: baseline; gap: var(--s-1); margin: 0 0 var(--s-1); }
  .group-label { font-weight: 600; color: var(--fg); font-size: var(--t-support); }
  .group-count { font-variant-numeric: tabular-nums; font-size: var(--t-support); color: var(--mut); }
  .chips { list-style: none; display: flex; flex-wrap: wrap; gap: var(--s-0); margin: 0; padding: 0; }
  .chip {
    padding: var(--s-0) var(--s-2); border-radius: var(--r-pill);
    font-size: var(--t-support); background: var(--field); color: var(--mut);
  }
  /* Peach means attention and nothing else (M67), so only the waitlist chip
     keeps it; in is neutral, and out and no-reply are outlines that recede. */
  .chip-in { background: var(--field); color: var(--fg); }
  .chip-out, .chip-pending { background: transparent; color: var(--mut); box-shadow: inset 0 0 0 1px var(--line); }
  .chip-waitlisted { background: var(--warn-bg); color: var(--warn); }
  /* The viewer's own chip (M10 §3.5): a solid fill of the group's own colour
     family, so "am I counted?" is answered by colour, not by hunting for a
     name. chip-in and chip-waitlisted each have an accent family above to
     invert to a solid version of; chip-out and chip-pending have none —
     both fall back to the plain neutral chip tint above without their own
     rule — so they get an explicit solid fg/bg inversion instead of
     silently keeping the unhighlighted tint. Text stays the player's real
     name throughout; this is a colour cue only. */
  .chip-in.chip-you, .chip-waitlisted.chip-you, .chip-out.chip-you, .chip-pending.chip-you {
    background: var(--fg); color: var(--card-raised); font-weight: 600;
  }
  .set-by { display: block; margin: var(--s-1) 0 0; font-size: var(--t-support); color: var(--mut); }
`;

/**
 * Cards for the dashboard's list of fixtures (J7, BR-25). Each one repeats
 * the single-fixture page's own stack of elements (heading, kickoff, venue,
 * status badge, headline, buttons — styled by `FIXTURE_STYLES_CSS` above) at
 * a smaller scale, so the two pages read as one product rather than two
 * visual languages.
 *
 * "Fixture" is the sanctioned domain term. This block used to be named
 * `.game-list`/`.game-card` — a workaround for the same holding-page leak
 * `SQUAD_STYLES_CSS` describes, from back when this CSS was unconditionally
 * inlined into the public holding page too and so had to dodge every word
 * `test/routes/access.test.ts` forbids there. It is dashboard-only CSS now,
 * never reaching that page, so the workaround is gone with it.
 */
export const DASHBOARD_STYLES_CSS = `
  /* A card's title link reads as a title, not a link: --fg, underlined only
     on hover or focus (M67). A card that is one destination is itself the link. */
  .fixture-card h2 a, .fixture-card h3 a { color: var(--fg); text-decoration: none; }
  .fixture-card h2 a:hover, .fixture-card h2 a:focus-visible,
  .fixture-card h3 a:hover, .fixture-card h3 a:focus-visible { text-decoration: underline; }
  a.fixture-card { display: block; color: inherit; text-decoration: none; }
  a.fixture-card:hover h2, a.fixture-card:focus-visible h2 { text-decoration: underline; }
  .fixture-list { list-style: none; margin: var(--s-4) 0 0; padding: 0; }
  .fixture-card {
    padding: var(--s-3) var(--s-3) var(--s-3); margin-bottom: var(--s-3);
    border: none; border-radius: var(--r-card); background: var(--card-raised);
  }
  .fixture-card h2 { margin: 0 0 var(--s-0); font-size: var(--t-lead); font-family: inherit; font-weight: 600; line-height: 1.3; }
  /* Still 0.9rem for the account page's history row, which wears this same
     card class with a bare headline and no answer block around it. */
  .fixture-card .viewer-headline { margin-top: var(--s-3); font-size: var(--t-lead); }
  /* The dashboard's own card puts that headline inside the answer block, whose
     padding is the gap — so the block's reset must win here. It cannot win on
     order: this file's rule above and the .answer .viewer-headline rule in
     FIXTURE_STYLES_CSS are both (0,2,0), and this block loads second, so the
     0.9rem would silently take a stacked margin inside the block's padding.
     Three classes is the deliberate resolution, and it holds whichever order
     the two blocks are listed in. */
  .fixture-card .answer .viewer-headline { margin-top: 0; }
  .fixture-card .responses { margin-bottom: 0; }

  /* The owned-games section: one row per game the viewer organises, each a
     link into it (M12 §3.5).

     No comment here may quote that section's heading verbatim. This block is
     rendered into the page, so a quoted heading is indistinguishable from the
     real one to the tests that assert an owner-less dashboard never shows it
     — which is exactly how this comment first broke three of them.

     Without a rule here this is the browser's default bulleted list — discs
     and a UA indent — sitting directly under a column of bordered fixture
     cards. It was the last one left in the app: every other list here is
     either a styled row or a chip.

     The row shape is restated rather than borrowed. Widening ul.squad > li to
     reach this markup is banned outright (M10 whole-branch review, Critical
     1): a bare descendant selector is (0,1,1) and beats a chip's own (0,1,0)
     .chip whatever the block order, and this app nests li inside li. Reusing
     the .squad class instead would be the same mistake by another route — a
     game is not a squad member, so the next rule written for a squad row
     would silently restyle this list too.

     Not .fixture-card either: a card up there carries a heading, a status
     badge, a headline and two response buttons, and a row down here is a name
     and nothing else. Borrowing it would put a second, competing card idiom
     in one column.

     Scoped ul.owned-games > li for the same specificity reason ul.squad > li
     and ul.fixtures > li are scoped.

     The anchor carries the 44px floor, not the li: the li's padding is not
     what a finger lands on. Most rows are entirely link, but a row for a game
     the viewer owns (M20 B3) has a trailing ownership note outside the
     anchor — flex-with-space-between on the li keeps that note on the same
     line as the name instead of wrapping under it, which is what a bare block
     anchor (100% width, nothing to its right) did the one time this went
     unstyled and unnoticed until the rendered page was actually looked at.
     Flex items do not grow by default, so the anchor also needs its own
     flex: 1 — without it, a row with no note (the common case, every game the
     viewer does not own) shrinks the anchor to the width of its text and
     leaves the rest of the row looking tappable but dead. */
  /* The bottom margin is not decoration: paragraphs get zero margin from the
     layout's base rule, so the footer's run of account links lands hard
     against the last row's bottom border and reads as a fourth row of this
     list. */
  .owned-games {
    list-style: none; margin: var(--s-1) 0 var(--s-3); padding: 0; text-align: left;
    border-top: 1px solid var(--line);
  }
  ul.owned-games > li {
    border-bottom: 1px solid var(--line);
    display: flex; align-items: center; justify-content: space-between;
  }
  ul.owned-games > li > a {
    display: flex; align-items: center; min-height: 44px; flex: 1;
    padding: var(--s-1) 0; font-size: var(--t-body);
  }
  ul.owned-games > li > .detail { white-space: nowrap; padding: 0 0; }
  /* The archived fold (M41). FORM_CSS's details rule is not on this page, so
     without these the summary sits flush against "Set up a game". */
  .archived-games { margin: var(--s-3) 0; }
  .archived-games > summary { color: var(--mut); }
  .archived-games > ul.owned-games { margin-top: var(--s-1); }

  /* The onboarding card (M19). Its own idiom, not .fixture-card: a card up
     there is a fixture with buttons, and this is a short list of links with a
     dismiss control. */
  .onboarding {
    margin-top: var(--s-3); padding: var(--s-3) var(--s-3) var(--s-2);
    border: none; border-radius: var(--r-card); background: var(--card-raised);
  }
  .onboarding h2 { font-family: inherit; font-weight: 600; line-height: 1.3; margin: 0 0 var(--s-0); font-size: var(--t-lead); }
  .onboarding ul { list-style: none; margin: 0; padding: 0; }
  .onboarding li a {
    display: flex; align-items: center; min-height: 44px; font-size: var(--t-body);
  }
  .onboarding form { display: flex; justify-content: flex-end; margin-top: var(--s-0); }
  /* The install hint is pointless inside the installed app itself. This is
     the server's only way to know: no script runs on this page, but the
     display mode is a pure CSS fact. */
  @media (display-mode: standalone) {
    .onboarding li.hint-install { display: none; }
  }
`;

/**
 * The sign-in page's email form. Nowhere else needs it: the refusal pages
 * and the "check your inbox" page in `src/views/signin.ts` only ever use the
 * global `.nudge`/`.button`/`.signout` primitives.
 *
 * The same stacked, full-width, big-tap-target shape as `.button` and
 * `.responses`, so this page and the response pages read as one product. The
 * input borrows the button's border, radius and height rather than
 * introducing a second control style.
 */
export const SIGNIN_STYLES_CSS = `
  .signin { display: flex; flex-direction: column; gap: var(--s-1); margin: var(--s-4) 0 var(--s-1); }
  .signin label { text-align: left; font-size: var(--t-body); color: var(--mut); }
  .signin input {
    width: 100%; min-height: 52px; padding: var(--s-2) var(--s-3);
    border-radius: var(--r-field); border: 2px solid var(--line);
    background: var(--bg); color: var(--fg); font: inherit; font-size: var(--t-lead);
  }
  .signin .button { margin-top: var(--s-0); }
`;

/**
 * The passkey affordance, on the two pages that have one: the sign-in page's
 * "sign in with a passkey" button and `/app/passkeys`' "add a passkey" button
 * plus its list of the ones already registered.
 *
 * Its own block rather than an extension of `SIGNIN_STYLES_CSS` because the
 * passkeys page has no email form and the sign-in page has no list, so
 * sharing one block would ship each page rules it cannot use.
 *
 * Both affordances ship `hidden` and are revealed by script
 * (`src/views/scripts.ts`). Nothing here reserves space for them or draws a
 * separator above them, so a browser that never runs that script sees a page
 * indistinguishable from the one before passkeys existed — which is also why
 * `[hidden] { display: none !important; }` is in `STYLES`: `.passkey`'s
 * `display: flex` would otherwise beat the UA default and reveal a button to
 * exactly the people who cannot use it.
 */
export const PASSKEY_STYLES_CSS = `
  .passkey { display: flex; flex-direction: column; gap: var(--s-1); margin: var(--s-4) 0 var(--s-1); }
  .passkey p { font-size: var(--t-body); }

  .passkey-list {
    list-style: none; margin: var(--s-3) 0 0; padding: 0; text-align: left;
    border-top: 1px solid var(--line);
  }
  .passkey-list li {
    padding: var(--s-1) 0; border-bottom: 1px solid var(--line); color: var(--fg);
  }
`;

/**
 * Every page-specific block, for `layout()`'s `pageStyles` parameter to be
 * typed against. See the module comment above for what enforces membership.
 */
/**
 * The cancellation confirmation form. Lives here rather than in
 * `src/views/cancel.ts` because every page-specific block must be a member of
 * `PAGE_STYLE_BLOCKS` — `src/security/csp.ts` hashes exactly that set, and a
 * block defined outside it is silently dropped by the browser. This one
 * arrived from M4, which had its own two-hash CSP and no enumeration to join;
 * the merge caught it because the CSP test checks what each page actually
 * renders rather than the header string.
 */
export const CANCEL_STYLES_CSS = `
  .cancel-form { margin-top: var(--s-4); text-align: left; }
  .cancel-form label { display: block; margin-bottom: var(--s-1); color: var(--fg); font-weight: 600; }
  .cancel-form textarea {
    width: 100%; min-height: 6rem; padding: var(--s-2) var(--s-2);
    border-radius: var(--r-field); border: 1px solid var(--line);
    background: var(--bg); color: var(--fg); font: inherit; font-size: var(--t-body);
  }
  .cancel-form .hint { margin-top: var(--s-1); font-size: var(--t-support); }
  .cancel-form .button.danger { margin-top: var(--s-3); width: 100%; }
  .cancel-form + .keep-link { margin-top: var(--s-1); }
  /* The back-out link (M10 §3.7, restored by the whole-branch review's
     Important 3). .button is shared with real button elements, which get no
     underline from the user agent in the first place; every other anchor in
     the app is inline body copy that wants one (STYLES has no blanket rule
     removing it), so an anchor wearing .button is the one place that default
     reads as broken next to a filled control -- without this it renders
     underlined beside the solid red submit above it. Only text-decoration is
     touched: .button already sets display: flex on itself, which is what
     centres its label regardless of the element it is applied to, and margin
     here is the same 1.25rem the danger button above gets so the two read as
     a matched pair. */
  .form-error {
    margin-top: var(--s-3); padding: var(--s-2) var(--s-3); border-radius: var(--r-field);
    background: var(--warn-bg); color: var(--warn); font-size: var(--t-body); text-align: left;
  }
  .cancel-heading { margin-top: 0; }
`;

/**
 * Forms and owner pages: left-aligned, wider than the shared 30rem column,
 * with real labels above real inputs.
 *
 * Wider column only. The left alignment that used to be here is the default
 * now (M10 §2.3) and repeating it would hide the fact that it moved.
 */
export const FORM_CSS = `
  main { max-width: 40rem; }
  /* Paragraph spacing, for pages that are mostly prose. layout()'s reset is
     p { margin: 0 } so that cards and rows control their own gaps; a page that
     is several paragraphs of explanation needs it back, or the whole thing
     reads as one block. */
  .field { margin: var(--s-3) 0; }
  .field label { display: block; font-weight: 600; margin-bottom: var(--s-0); }
  /* A resting border, not border: none. A select keeps the browser's own
     border and chevron whatever this says, so a borderless text input beside
     one reads as the disabled half of a pair -- worst on the account page,
     where the editable Name field sits directly above the read-only email
     printed as plain text and the two looked equally uneditable. */
  .field input, .field select, .field textarea {
    width: 100%; padding: var(--s-1) var(--s-2); font: inherit;
    color: var(--fg); background: var(--field);
    border: 1px solid var(--line); border-radius: var(--r-field);
  }
  .field textarea { min-height: 8rem; }
  .field .error { display: block; margin-top: var(--s-0); color: var(--warn); font-size: var(--t-support); }
  /* The caption above a value the page is only reading out to the viewer, and
     the value itself — the paragraph immediately after it, so the pair carries
     one class between them rather than two names for one idea.

     Deliberately not .read-only: that box's dashed border says there is
     nothing here to act on, which is true of an empty list and false of a
     value, where the border instead reads as a disabled field the viewer
     might once have been able to type into. Nothing on these pages ever was.

     The value is lifted off the base paragraph colour because that colour is
     the same muted grey as the caption, and a caption indistinguishable from
     its own value is no caption at all. The bottom margin is here rather than
     on whatever follows because what follows differs per page. */
  .readout-label { margin-top: var(--s-3); font-size: var(--t-support); color: var(--mut); }
  .readout-label + p { color: var(--fg); margin-bottom: var(--s-3); }
  .field-invalid input, .field-invalid select, .field-invalid textarea { outline: 2px solid var(--warn); outline-offset: 1px; }
  .row { display: flex; gap: var(--s-3); }
  .row .field { flex: 1; }
  /* A checkbox with a label and an explanatory hint. Written as a grid with
     the control spanning both rows rather than as a .field: a .field puts its
     label above a full-width input, which for a checkbox means a lone 1.4rem
     box floating under its own caption, and the hint then reads as belonging
     to whatever follows. The columns pin the control to the right of both
     lines of text at every width, so the hint can wrap to three lines without
     the tick moving. 52px because the whole row is the label's hit area — a
     bare checkbox is about 22px, well under the phone floor. */
  /* The checkbox leads and the text follows (M67), the box centred on the
     label's first line so a hint of any length wraps under the label. */
  .switch-row { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start;
    gap: var(--s-0) var(--s-2); min-height: 52px; padding: var(--s-1) 0; border-bottom: 1px solid var(--line); }
  .switch-row label { grid-column: 2; grid-row: 1; font-weight: 600; }
  .switch-row .hint { grid-column: 2; grid-row: 2; font-size: var(--t-support); color: var(--mut); }
  .switch-row input { grid-column: 1; grid-row: 1 / span 2; margin-top: calc((1.6em - 20px) / 2); }
  /* A section, not a box (M67): the fieldset stays for the grouping and its
     legend reads as the section heading. */
  .notify-group { border: 0; padding: 0; margin: var(--s-5) 0 0; min-width: 0; }
  .notify-group legend {
    padding: 0; margin-bottom: var(--s-1);
    font-family: "Caprasimo", "Figtree", serif; font-weight: 400; font-size: var(--t-lead); line-height: 1.1; color: var(--fg);
  }
  /* The fixture-message audience radios (audienceFields in broadcast.ts).
     Without this, .field input above turns each radio into a full-width
     bordered box that centres its own dot, while .field label stacks the
     caption text on the line beneath it — a viewer cannot tell which dot
     belongs to which option (M15 review, Critical 1). Own class rather than
     narrowing .field input: other pages rely on that rule styling a normal
     text/select/textarea input the usual way.
     .audience-group label ties .field label at (0,1,1) — the same tie
     .switch-row label above breaks by coming later in this block; source
     order, not specificity, is what makes this win. .audience-group
     input[type=radio] outranks .field input on specificity alone
     ((0,2,1) vs (0,1,1)), so that half doesn't depend on order. 52px matches
     .switch-row's touch-target floor: the whole row is the label's hit
     area, not just the 1.4rem dot. */
  .audience-group { border: 1px solid var(--line); border-radius: var(--r-field); padding: 0 var(--s-3); }
  .audience-group.field-invalid { border-color: var(--warn); }
  .audience-group legend { font-weight: 600; padding: 0 var(--s-0); }
  .audience-group label {
    display: flex; align-items: center; gap: var(--s-2);
    min-height: 52px; padding: var(--s-1) 0; margin-bottom: 0; font-weight: 400;
    border-bottom: 1px solid var(--line);
  }
  .audience-group label:last-of-type { border-bottom: none; }
  /* An audience nobody is in (M52). Dimmed and not-allowed rather than hidden:
     the organiser needs to see that "On the waitlist (0)" exists and is empty,
     which is information about the fixture, not clutter. */
  .audience-group label.audience-none { color: var(--mut); cursor: not-allowed; }
  /* The Invites fieldset's dependants (M52), dimmed live and with no script:
     :has() lets the fieldset react to its own checkbox, so a page that never
     runs any JavaScript still shows these as inert when priority order is off.
     Opacity only — they stay focusable and submittable, because turning the
     switch on and setting the fallback in one save is the ordinary case. A
     browser without :has() simply shows them as before. */
  .gated-note { color: var(--mut); font-size: var(--t-support); margin: var(--s-2) 0 0; }
  fieldset:has(input[name="gatedInvitesEnabled"]:not(:checked)) .gated-dependants {
    opacity: 0.55;
  }
  .audience-empty { color: var(--warn); font-size: var(--t-support); margin: var(--s-2) 0 var(--s-0); }
  .audience-group input[type="radio"] {
    flex: 0 0 auto; width: 1.4rem; height: 1.4rem; padding: 0; border: none;
    accent-color: var(--accent);
  }
  details { margin: var(--s-4) 0; border-top: 1px solid var(--line); padding-top: var(--s-3); }
  /* The archive link under the edit form (M41): apart from Save, so a hand
     reaching for the primary action does not land on the irreversible one. */
  .archive-link { margin-top: var(--s-6); padding-top: var(--s-3); border-top: 1px solid var(--line); }
  .qr { margin: var(--s-3) 0; max-width: 240px; }
  .invite-link { display: flex; gap: var(--s-1); align-items: center; }
  .invite-link input {
    flex: 1; font-size: var(--t-support);
    background: var(--field); border: none; border-radius: var(--r-field);
  }
  /* Without this, .button's own flex: 1 (from STYLES) matches .invite-link
     input's flex: 1 above, so the field and the Copy button split the row
     exactly in half regardless of content — on the one page whose whole
     purpose is this URL, truncating it to a fragment like
     "https://makethe.team/j" (M10 whole-branch review, Minor 9). Fixed size,
     content-sized, so the input takes whatever room the button does not need. */
  .squad { list-style: none; padding: 0; }
  /* Scoped to ul.squad > li, matching SQUAD_STYLES_CSS's identically-shaped
     row rule (see the comment there) — not the bare ".squad li" this used to
     be. The player's page wraps its chips in a div.squad, not a ul, precisely
     so a bare selector here cannot also reach li.chip inside ul.chips inside
     it; a bare ".squad li" beats a chip's own (0,1,0) ".chip" on specificity
     regardless of which <style> block comes later, and did exactly that until
     this was scoped (M10 whole-branch review, Critical 1). */
  ul.squad > li { padding: var(--s-1) 0; border-bottom: 1px solid var(--line); }
  /* A squad row is a name plus two controls, one of which is a block-level
     form element. Without a layout they stack into three lines per member and
     the list reads as a mess. The form's own margin is zeroed because it is a
     block-level element and carries one.
     (No literal tag written here — test/routes/join.test.ts parses the first
     form element out of a rendered page, and a tag inside a style block is
     indistinguishable from a real one to that parser.)

     Grid, not flex. Flex wrapping made the row's shape depend on how long the
     member's name happened to be: at 390px a short name pulled the button up
     onto its line and pushed the Remove link down alone, while a longer name
     took a line of its own with both controls beneath — two rows of identical
     markup laid out differently, which reads as broken. Found by the browser
     suite's visual capture; no string assertion could see it. Grid fixes the
     columns, so every row has the same shape whatever the name. */
  ul.squad > li {
    display: grid; grid-template-columns: 1fr auto;
    align-items: center; gap: var(--s-1) var(--s-2);
  }
  /* Placement, not auto-placement — the half of the grid this rule was
     missing, and the reason a two-part row looked right while a three-part
     one did not.

     The organiser's fixture row is not always a name and a control. It can
     carry a status word, and an attribution line saying who set the answer:
     up to three pieces of text beside the control. Auto-placement walks those
     into whatever cell is free, so on that page the third piece landed in
     column 2 and the control was pushed down into column 1, where the 1fr
     stretched it from the left margin to most of the width — a control of a
     visibly different size and position from the compact one on every row
     above it. The row's shape depended on how many children it happened to
     have, which is the same defect as depending on how long the name is,
     wearing a different coat.

     So the text goes in column 1 and the control in column 2, said out loud.
     The control sits in row 1 — beside the name, not centred against the
     stack. That is a measurement, not a preference. A grid item that spans
     several tracks contributes its height to all of them, so pinning the
     control across the text rows (the .switch-row idiom above, which is right
     for its own two-line row) inflates the empty tracks under a one-line row
     and leaves the name sitting in the top third of it, 13px above the
     control it belongs to. Every row in a real squad has one line of text, so
     that was the common case paying for the rare one. In row 1 the name and
     the control are in the same track, so they are level in every row shape
     this markup can produce, and any support lines hang beneath the pair.

     Nothing here refers to how many pieces of text a row has, so a fourth
     piece would stack under the third and change nothing else.

     A bare text node (the other-squads list on the leave page) has no class
     to select. It does not need one: it is an anonymous item, and with the
     control pinned to column 2 the only cell left for it is column 1. */
  ul.squad > li > .name, ul.squad > li > .status, ul.squad > li > .set-by { grid-column: 1; }
  ul.squad > li > form { grid-column: 2; grid-row: 1; }
  /* A row with *two* controls (M46: "invite now" beside the mark-in segment)
     wraps them in one element, and this is why. The rule above pins every
     direct-child form to the same single cell — column 2, row 1 — so a second
     form does not sit beside the first, it sits **on top of it**: same cell,
     same track, the later one painted over the earlier. The page renders, the
     markup contains both buttons, and one of them is simply invisible. No
     string assertion can see that; it was found by measuring the rendered row.
     One wrapper in the cell, laying its own children out, is the fix.
     Wrapping is allowed because two controls plus a long name do not fit on one line
     at 390px, and a row that overflows sideways is worse than one two lines
     tall — the same trade the grid above already makes. */
  ul.squad > li > .row-controls {
    grid-column: 2; grid-row: 1;
    display: flex; align-items: center; justify-content: flex-end;
    gap: var(--s-1); flex-wrap: wrap;
  }
  ul.squad > li form { margin: 0; }
  /* The shared 52px tap target is kept — this only stops the button growing
     to the row's full width the way it does inside .responses / .actions. */
  /* The per-member disclosure (M10 §3.8). Deliberately not the general
     details rule above, which is for the game form's optional sections and
     carries a top border and a 1.5rem margin — fourteen of those would be a
     worse page than the fourteen buttons this replaces. */
  .member-actions { margin: 0; border: 0; padding: 0; }
  .member-actions summary { min-height: 44px; font-weight: 500; font-size: var(--t-support); color: var(--mut); }
  .member-actions[open] { grid-column: 1 / -1; }
  .member-actions form { margin: var(--s-1) 0; }
  /* The segmented mark-in/mark-out (M10 §3.3). A shared rounded track with two
     halves, sized to content — the .button primitive is a 52px full-width tap
     target and two of them per row is what made a fourteen-person squad
     unreadable. 44px keeps each half a legitimate phone target.
     Here, in FORM_CSS, rather than in SQUAD_STYLES_CSS just above: that block
     is shared with the player's own fixture page, which has no controls at
     all (it only ever reads squad state) and must not carry rules for a
     control it can never render. */
  .segment { display: flex; margin: 0; padding: var(--s-0); gap: var(--s-0); border-radius: var(--r-pill); background: var(--field); }
  .segment .seg {
    min-height: 44px; padding: var(--s-1) var(--s-3); border: 0; border-radius: var(--r-pill);
    background: transparent; color: var(--mut);
    font: inherit; font-size: var(--t-support); font-weight: 600; cursor: pointer;
  }
  /* The pressed segment, In or Out alike, takes the one selected state (M67):
     a verdict colour on "In" read as approval, which a pressed control is not. */
  .segment .seg.on, .segment .seg.out { background: var(--fg); color: var(--card-raised); }
  .problem { margin-top: var(--s-3); padding: var(--s-2) var(--s-3); border-radius: var(--r-field); background: var(--warn-bg); color: var(--warn); font-size: var(--t-body); text-align: left; }
`;

/**
 * The team picker on the owner's fixture page (BR-35, M9).
 *
 * Every row is a radio group, and the whole picker is one form, because the
 * page must work with JavaScript off — so this block only has to make a
 * stack of radios readable, never to fake a drag-and-drop affordance. Task
 * 7's enhancement layers on top of exactly this markup and must not need the
 * layout to change underneath it.
 *
 * `fieldset`/`legend` are reset to nothing visual: the fieldset is here so
 * that a screen reader announces the player's name before the two side
 * choices, not for the browser's default box, which would put a border round
 * every member of the squad.
 */
export const TEAM_PICKER_CSS = `
  /* The M29 hand-over control. Its own selectors (.picker-control,
     .picker-choice) collide with nothing in any other block — checked
     against test/views/style-cascade.test.ts's enumeration — so it lives
     here rather than in a block of its own, and there is nothing new to
     register in PAGE_STYLE_BLOCKS (src/security/csp.ts). */
  .picker-control { display: flex; flex-direction: column; gap: var(--s-0); align-items: flex-start; }
  /* The same 44px hit area every other radio row on this page gets, for the
     same reason: these are chosen on a phone, standing on a touchline. */
  .picker-choice {
    display: flex; align-items: center; gap: var(--s-1);
    min-height: 44px; font-size: var(--t-body); color: var(--mut);
  }
  .picker-choice input { width: 1.1rem; height: 1.1rem; accent-color: var(--accent); }
  .team-note { margin: var(--s-1) 0; color: var(--mut); font-size: var(--t-body); }
  .team-workspace {
    margin: var(--s-5) 0; padding: var(--s-3); border-radius: var(--r-card); background: var(--card-raised);
  }
  .team-workspace h2 { margin: 0 0 var(--s-2); }
  .team-workspace h3 { overflow-wrap: anywhere; }
  .team-workspace .team-note { margin: var(--s-1) 0; color: var(--mut); font-size: var(--t-support); }
  .team-workspace .team-counts { display: flex; flex-wrap: wrap; gap: var(--s-1) var(--s-3); margin: var(--s-3) 0; }
  .teams { list-style: none; margin: 0; padding: 0; }
  .teams li { border-bottom: 1px solid var(--line); padding: var(--s-2) 0; }
  /* Name and side on the left, the A/B track on the right (M67). */
  .teams fieldset {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--s-2);
    min-width: 0; margin: 0; padding: 0; border: 0;
  }
  .teams legend { float: left; padding: 0; font-weight: 600; overflow-wrap: anywhere; }
  /* Inside a half-width side column there is no room beside the name, so the
     name takes the width and the A/B track sits beneath it. */
  .teams.team-drop fieldset { grid-template-columns: minmax(0, 1fr); }
  .teams.team-drop .sides { grid-column: 1; grid-row: auto; margin-top: var(--s-1); }
  .teams .row-side { grid-column: 1; display: none; align-items: center; gap: var(--s-0); font-size: var(--t-support); }
  .teams fieldset:has(input[value="a"]:checked) .row-side-a,
  .teams fieldset:has(input[value="b"]:checked) .row-side-b,
  .teams fieldset:not(:has(input[type="radio"]:checked)) .row-side-none { display: flex; }
  .teams .row-side-a { color: var(--side-a-fg); }
  .teams .row-side-b { color: var(--side-b-fg); }
  .teams .row-side-none { color: var(--warn); }
  /* With script the side columns and the unpicked pool already say which side
     a row is on, so the per-row label would only repeat them. */
  .team-workspace:has(#team-columns:not([hidden])) .teams .row-side { display: none; }
  /* Each player's side choice is the same segmented track as the squad's
     In/Out control (M67). */
  .teams .sides {
    grid-column: 2; grid-row: 1 / span 2; display: inline-flex; gap: var(--s-0); margin: 0; padding: var(--s-0);
    border-radius: var(--r-pill); background: var(--field);
  }
  .teams .sides label {
    position: relative; display: flex; align-items: center; justify-content: center;
    min-width: 52px; min-height: 44px; border-radius: var(--r-pill);
    background: transparent; color: var(--mut); font-weight: 600; cursor: pointer;
  }
  /* Keep native radio focus, arrow keys and form values behind the compact labels. */
  .teams .sides input {
    position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; margin: 0;
    opacity: 0; cursor: pointer;
  }
  .teams .sides label:has(input:checked) { background: var(--fg); color: var(--card-raised); }
  /* The radio is invisible under its label, so the label shows the ring. */
  .teams .sides label:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .team-columns { display: none; }
  .team-columns:not([hidden]) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-2); margin: var(--s-3) 0; }
  .team-column { min-width: 0; padding: var(--s-2); border-radius: var(--r-field); }
  .team-column.side-a { background: var(--side-a-bg); color: var(--side-a-fg); }
  .team-column.side-b { background: var(--side-b-bg); color: var(--side-b-fg); }
  .team-column .team-total, .team-column .team-total [data-count] { color: inherit; }
  .team-column h3 { margin: 0; font-size: var(--t-body); }
  .team-letter { font-weight: 600; font-size: var(--t-support); }
  .team-total { margin: var(--s-0) 0 var(--s-1); font-size: var(--t-support); color: var(--mut); }
  .team-total [data-count] { font-weight: 700; color: var(--fg); }
  .team-drop { min-height: 3.5rem; }
  .team-pool-heading { margin: var(--s-3) 0 0; font-size: var(--t-body); }
  #team-pool { border-bottom: 1px dashed var(--line); }
  .teams li.dragging { opacity: 0.5; }
  .teams.over { outline: 2px dashed var(--link); outline-offset: 2px; }
  .team-draft-status { margin: var(--s-3) 0 var(--s-1); font-size: var(--t-support); color: var(--mut); }
  .team-actions { display: grid; gap: var(--s-1); margin-top: var(--s-2); }
  #team-publish { border-top: 1px solid var(--line); margin-top: var(--s-3); padding-top: var(--s-3); }
  @media (max-width: 40rem) {
    .team-workspace { padding: var(--s-2); }
    .team-columns:not([hidden]) { gap: var(--s-1); }
    .team-column { padding: var(--s-1); }
    .teams legend { font-size: var(--t-support); }
  }

`;

/**
 * `/privacy` (M7c) — a page of prose, which nothing else in this product is.
 *
 * Its own block rather than reusing `FORM_CSS`: that block widens the column
 * for pages with real forms and carries a dozen rules for inputs, squad rows
 * and disclosures that this page can never render. The only thing the two
 * genuinely share is the wider measure, which is one line.
 *
 * The paired what/why entries are a definition list in spirit but not in
 * markup — a `dl` puts the term and its description in separate boxes that
 * are awkward to keep together when the term is a whole sentence, which
 * every one of these is.
 */
export const PRIVACY_STYLES_CSS = `
  main { max-width: 40rem; }
  .lede { font-size: var(--t-lead); color: var(--fg); margin-bottom: var(--s-4); }
  /* The contents (M55). A run of links separated by middots rather than a
     bulleted list: eight bullets is a screenful on a phone, and the reader
     would meet a table of contents before the sentence that tells them what
     the page is for. Ruled top and bottom so it reads as apparatus rather
     than as the page's first section.

     line-height 2 is not decoration — the links wrap onto three or four lines
     at 390px, and at the default 1.6 the wrapped rows sit close enough that a
     thumb aimed at one lands on its neighbour. */
  .contents {
    margin: 0 0 var(--s-5); padding: var(--s-1) 0;
    border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
    font-size: var(--t-support); line-height: 2;
  }
  .held { margin: 0 0 var(--s-3); }
  .held-what { color: var(--fg); font-weight: 600; }
  .held-why { margin-top: var(--s-0); }
  .updated { margin-top: var(--s-6); padding-top: var(--s-3); border-top: 1px solid var(--line); font-size: var(--t-support); }
`;

/**
 * The offline page (M13). One rule beyond the shared primitives: the mark is
 * shown at a size that reads as an illustration rather than a favicon.
 */
export const OFFLINE_STYLES_CSS = `
  .offline-mark { width: 88px; height: 88px; border-radius: 22%; margin: 0 auto var(--s-4); display: block; }
`;

/**
 * The "This device" panel on the account page (M13; merged with the
 * notification control at M20 B5). Its own block rather than an extension of
 * `FORM_CSS`: `renderThisDeviceSection` (`src/views/install.ts`) is the one
 * place this markup exists, so its canonical CSS lives beside the other
 * single-page blocks above rather than folded into the wider form
 * stylesheet every owner page also carries.
 */
export const INSTALL_STYLES_CSS = `
  .device-panel { margin-top: var(--s-5); padding: var(--s-3) var(--s-3) var(--s-3); border: none; border-radius: var(--r-card); background: var(--card-raised); }
  .device-panel h2 { margin: 0; }
  .device-intro { margin: var(--s-0) 0 0; color: var(--mut); font-size: var(--t-support); }
  .device-task { margin-top: var(--s-3); padding-top: var(--s-3); border-top: 1px solid var(--line); }
  .device-task h3 { margin: 0; font-size: var(--t-body); }
  .install { margin-top: var(--s-1); }
  .install > p:first-child, .install > [data-install-instructions] { margin-top: 0; }
  .install ol { margin: var(--s-1) 0 0; padding-left: var(--s-3); color: var(--mut); font-size: var(--t-support); }
  .install li + li { margin-top: var(--s-0); }
  .account-history { margin-top: var(--s-3); }
  .account-history .fixture-card { padding: var(--s-2) var(--s-3); margin-bottom: var(--s-2); border-radius: var(--r-card); }
  .account-history .fixture-card h3 { margin: 0 0 var(--s-0); font-size: var(--t-body); }
  .account-history .fixture-card p { margin: var(--s-0) 0 0; font-size: var(--t-support); }
  .account-history .fixture-card .viewer-headline { margin-top: var(--s-1); font-size: var(--t-support); }
`;

/**
 * The notification permission button and device list (M14 Task 12,
 * `renderPushBody` / `renderPushOffer` in `src/views/install.ts`) — spec
 * §11's states 3-5. The box/heading rules are scoped to `section.push`
 * specifically (not the bare `.push` class) because M20 B5 folded the
 * account page's copy into `renderThisDeviceSection`'s `.install` panel as a
 * plain `<div class="push">`, not a second `<section>` — a second box+margin
 * there would nest a card inside a card. `renderPushOffer`'s own
 * `<section class="push">` on `/r/:token` is unaffected: it is still the
 * only element these two rules match. The inner rules below (`.push h3`,
 * `.push .button`, …) stay unqualified because both the offer's `section`
 * and the account page's `div` need them.
 */
export const PUSH_STYLES_CSS = `
  section.push { margin-top: var(--s-5); padding: var(--s-3) var(--s-3); border: none; border-radius: var(--r-card); background: var(--card-raised); }
  section.push h2 { margin-top: 0; }
  .push h3 { margin: var(--s-3) 0 var(--s-1); font-size: var(--t-support); color: var(--mut); }
  .push .button { margin-top: var(--s-1); }

  table.push-devices { width: 100%; border-collapse: collapse; text-align: left; font-size: var(--t-support); }
  table.push-devices th {
    color: var(--mut); font-weight: 600; padding: var(--s-0) var(--s-1) var(--s-0) 0;
    border-bottom: 1px solid var(--line);
  }
  table.push-devices td { padding: var(--s-1) var(--s-1) var(--s-1) 0; border-bottom: 1px solid var(--line); color: var(--fg); vertical-align: middle; }
  table.push-devices td.push-actions { display: flex; gap: var(--s-1); justify-content: flex-end; padding-right: 0; }
  table.push-devices form { margin: 0; }
  .push .device-when { color: var(--mut); }
  .this-device {
    display: inline-block; margin-left: var(--s-1); padding: 0 var(--s-1);
    border-radius: var(--r-card); background: var(--field); color: var(--fg);
    font-size: var(--t-support); font-weight: 600; white-space: nowrap;
  }
  .push label.device-name {
    display: block; margin-top: var(--s-3); text-align: left;
    color: var(--mut); font-size: var(--t-support); font-weight: 600;
  }
  .push input.device-name-input {
    display: block; width: 100%; margin-top: var(--s-0); padding: var(--s-1) var(--s-2);
    border: 1px solid var(--line); border-radius: var(--r-field);
    background: var(--bg); color: var(--fg); font: inherit;
  }
`;

/**
 * Where the .danger-link explanation lives, because the rule itself cannot
 * carry one.
 *
 * .danger-link is in STYLES (src/views/layout.ts) — several pages offer a
 * destructive escape hatch as a link rather than a button, and a primitive
 * three pages share does not belong to any one of them. It gets no comment
 * beside it there: STYLES is inlined into the public holding page, and
 * test/routes/access.test.ts asserts that block names no page, file or
 * operation, so an explanatory comment there would leak the product's shape
 * to a signed-out visitor and fail that test.
 *
 * A link and never a button: M10 §3.2 keeps a filled --danger and a filled
 * --accent off the same screen, and every page that needs this already
 * spends its filled button on the safe action. Colour plus weight on a link
 * marks the dangerous one without a second fill competing for the eye.
 */

/**
 * The owner's invite page — the sharing card, and the QR code's disclosure.
 *
 * Its own block rather than more rules in FORM_CSS: that block is loaded by
 * every form and owner page in the product, and a card that only the invite
 * page can render would be dead CSS hashed into all of them.
 *
 * The QR code is a details/summary rather than always-on. It is the least
 * used of the three ways to pass an invite on, and at 240px it pushed the
 * link and the share button — which is what most people actually use —
 * below the fold on a phone. Its own rules zero the general details
 * treatment from FORM_CSS, whose top border and 1.5rem margin are for the
 * game form's optional sections and read as a page division here.
 */
export const INVITE_CSS = `
  .card { margin: var(--s-3) 0; padding: var(--s-3); border: none; border-radius: var(--r-card); background: var(--card-raised); }
  .card h2 { font-family: inherit; font-weight: 600; line-height: 1.3; margin: 0 0 var(--s-1); font-size: var(--t-body); }
  .card .actions { margin-top: var(--s-2); }
  .qr-toggle { margin: 0; border: 0; padding: 0; }
  /* The padding is the tap target, and it is not decoration. At the support
     size this control's line box is 1.4rem — 0.875rem against the body's
     inherited unitless line-height of 1.6, so 22.4px — which is legible but
     about half the 44px floor, and this is a phone-first page: an owner
     passing an invite on is standing next to the person taking it. 0.75rem
     top and bottom brings it to 46.4px.
     Padding and deliberately NOT min-height with display: flex, which is the
     obvious way to clear the floor: flex on a summary strips WebKit's native
     disclosure triangle, and that triangle is the only thing that says this
     line opens rather than being another piece of grey supporting text. */
  .qr-toggle summary { font-size: var(--t-support); color: var(--mut); }

  /* "Coming up" on the owner's game page: one line per fixture, each a link
     to it. Its own list rather than DASHBOARD_STYLES_CSS's .fixture-list /
     .fixture-card, which is the right shape for the dashboard — where a card
     carries a heading, a status badge, a headline and two response buttons —
     and the wrong one here, where a row is a date, a state and a count.
     Borrowing it would put a second, competing card idiom next to the invite
     .card above and ship this page three rules (.fixture-card h2,
     .viewer-headline, .responses) for elements it can never render.

     Not ul.squad, which is what this list used to wear. A fixture is not a
     person, and sharing the class means the next rule written for a squad row
     silently restyles the fixture list too.

     Scoped ul.fixtures > li for the same reason ul.squad > li is (see the
     comment there): a bare descendant selector beats a chip's own .chip on
     specificity, and this app has li elements inside li elements. */
  .fixtures { list-style: none; margin: 0; padding: 0; text-align: left; border-top: 1px solid var(--line); }
  /* The row is a flex line so the anchor below can be a flex item that fills
     it. A row is a date wrapped in the link plus a sibling span of state and
     count that is not part of it, and blockifying the anchor on its own would
     drop that span onto a second line — the row would grow from one line to
     two everywhere, to fix a tap target. min-height rather than the vertical
     padding this rule used to carry: the padding also applied to the empty
     state, which has no anchor to carry a height, and the row keeps the ~45px
     it already had instead of stacking 44px on top of 19px of padding. */
  ul.fixtures > li {
    display: flex; align-items: center; gap: var(--s-2); min-height: 44px;
    padding: 0 0; border-bottom: 1px solid var(--line); font-size: var(--t-body);
  }
  /* Constraint 9's 44px floor, the same shape as ul.owned-games > li > a. An
     anchor is inline by default and min-height does nothing to an inline box,
     so the hit area was the link text's own line box — about 25px in a row
     that already measured 45px, which is the trap: the row looks compliant
     and the thing you actually tap is not. display: flex blockifies it, and
     flex: 1 hands it every pixel the state and count do not need, so the
     empty stretch left of them is part of the link too. */
  ul.fixtures > li > a { display: flex; align-items: center; flex: 1; min-height: 44px; }
  /* The state and the headcount are context for the date, not peers of it —
     without the demotion all three read as one undifferentiated run of text
     and there is nothing to scan down the column for. */
  .fixtures .detail { color: var(--mut); font-size: var(--t-support); }
  /* The badge's own top margin is for standing under a heading; in a centred
     row it pushes the pill off the line its date sits on. */
  ul.fixtures > li > .status-badge { margin-top: 0; }
`;

/**
 * The admin allow-list page (M16). Selectors are namespaced under
 * `.allowlist` so this block cannot collide with SQUAD_STYLES_CSS's or
 * FORM_CSS's list and row rules at equal specificity — the cascade-order
 * failure test/views/style-cascade.test.ts exists to catch.
 */
export const ADMIN_ALLOWLIST_CSS = `
  ul.allowlist { list-style: none; padding: 0; margin: var(--s-3) 0; }
  ul.allowlist > li {
    display: flex; align-items: center; justify-content: space-between;
    gap: var(--s-3); padding: var(--s-1) 0; border-bottom: 1px solid var(--line);
    overflow-wrap: anywhere;
  }
  /* Secret-sourced entries have no remove button; mark them so the asymmetry
     reads as designed rather than broken. */
  ul.allowlist .provenance { color: var(--mut); font-size: var(--t-support); }
  /* The open-sign-ups switch (M30). Namespaced under .signup-mode so these
     rules cannot collide with another block at equal specificity. */
  .signup-mode {
    margin: var(--s-3) 0; padding: var(--s-3) var(--s-3); border-radius: var(--r-card);
    background: var(--card-raised);
  }
  .signup-mode h2 { font-family: inherit; font-weight: 600; line-height: 1.3; margin: 0 0 var(--s-0); font-size: var(--t-body); }
  .signup-mode p { margin: 0 0 var(--s-2); color: var(--mut); font-size: var(--t-support); }
  .signup-mode .state { color: var(--fg); font-weight: 600; }
  .allowlist-add { display: flex; gap: var(--s-2); align-items: flex-end; }
  .allowlist-add .field { flex: 1; margin: 0; }
`;

export const ADMIN_TOOLS_CSS = `
  .admin-intro { color: var(--mut); font-size: var(--t-support); margin: 0 0 var(--s-3); }
  ul.admin-tools { list-style: none; padding: 0; margin: var(--s-3) 0; }
  ul.admin-tools > li {
    padding: var(--s-2) 0; margin: 0; border-top: 1px solid var(--line);
  }
  ul.admin-tools > li > a { font-weight: 600; }
  ul.admin-tools .tool-note { color: var(--mut); font-size: var(--t-support); margin: var(--s-0) 0 0; }
  .admin-tool-section {
    margin: var(--s-4) 0 0; padding-top: var(--s-3); border-top: 1px solid var(--line);
  }
  .admin-tool-section h2 { font-family: inherit; font-weight: 600; line-height: 1.3; margin: 0 0 var(--s-1); font-size: var(--t-body); }
  .admin-tool-section > p { color: var(--mut); font-size: var(--t-support); }
  .admin-summary { padding: var(--s-3) var(--s-3); border-radius: var(--r-card); background: var(--card-raised); }
  ul.doors { list-style: none; padding: 0; margin: var(--s-3) 0; }
  ul.doors > li { padding: var(--s-0) 0; overflow-wrap: anywhere; }
  ul.doors .door-open { color: var(--fg); font-weight: 600; }
  ul.doors .door-shut { color: var(--mut); }
  table.admin-log { width: 100%; border-collapse: collapse; margin: var(--s-3) 0; }
  table.admin-log th, table.admin-log td {
    text-align: left; padding: var(--s-1) var(--s-1) var(--s-1) 0;
    border-bottom: 1px solid var(--line); overflow-wrap: anywhere;
    font-size: var(--t-support); vertical-align: top;
  }
  /* M32. Right-aligned so a column of counts can be compared down its digits;
     tabular figures so 11 and 99 occupy the same width. */
  table.admin-log th.usage-number, table.admin-log td.usage-number {
    text-align: right; font-variant-numeric: tabular-nums;
    /* The shared cell rule sets overflow-wrap to anywhere, which hyphenates a
       header like "Fixtures" mid-word once the column is narrow enough. These
       columns hold short labels and short numbers; neither may break. */
    white-space: nowrap; padding: var(--s-1) 0 var(--s-1) var(--s-2);
  }
  table.admin-log th.usage-day, table.admin-log td.usage-day {
    white-space: nowrap; padding-left: var(--s-3);
  }
  /* The per-game table is the widest thing on the page; this box lets it
     scroll rather than the whole page, if it ever outgrows the column. */
  .usage-scroll { overflow-x: auto; }
  /* The shared cell rule would otherwise break a game name mid-word
     ("Thurs / day / 7-a- / side") as soon as the four numeric columns
     squeeze this one. Between words is fine; inside one is not. */
  table.admin-log td.usage-name { overflow-wrap: normal; }
  /* The owners, on their own line under the game name. Block so it breaks the
     line without a <br>, and muted so the game name still leads the row. */
  span.usage-owner { display: block; color: var(--mut); margin-top: var(--s-0); }
  dl.usage-figures {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
    gap: var(--s-3); margin: var(--s-3) 0;
  }
  dl.usage-figures > div { border-bottom: 1px solid var(--line); padding-bottom: var(--s-1); }
  dl.usage-figures dt { color: var(--mut); font-size: var(--t-support); }
  dl.usage-figures dd {
    margin: var(--s-0) 0 0; font-size: var(--t-lead); font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  p.usage-warning {
    background: var(--warn-bg); color: var(--warn);
    padding: var(--s-1) var(--s-2); border-radius: var(--r-field); margin: var(--s-3) 0;
  }
`;

/**
 * The "Post to WhatsApp" card (M22) — `src/views/whatsapp.ts`. Every rule is
 * namespaced under `.whatsapp` so this block cannot collide with another at
 * equal specificity, the failure test/views/style-cascade.test.ts exists to
 * catch; test/views/whatsapp.test.ts checks the namespacing directly.
 */
export const WHATSAPP_CSS = `
  /* text-align: left because the cancelled page is a centred layout and a
     centred message would centre every line of the textarea too. */
  .whatsapp { margin: var(--s-3) 0; padding: var(--s-3); border-radius: var(--r-card); background: var(--card-raised); text-align: left; }
  .whatsapp h2 { font-family: inherit; font-weight: 600; line-height: 1.3; margin: 0 0 var(--s-0); font-size: var(--t-body); }
  .whatsapp h3 { margin: var(--s-3) 0 var(--s-0); font-size: var(--t-support); color: var(--mut); }
  .whatsapp p { margin: 0 0 var(--s-1); color: var(--mut); font-size: var(--t-support); }
  /* Its own field rules rather than FORM_CSS's .field textarea: this is not a
     form field, it is the message on show, and FORM_CSS is not on every page
     the card appears on. */
  .whatsapp textarea {
    display: block; width: 100%; box-sizing: border-box; margin: 0;
    padding: var(--s-1) var(--s-2); border: 1px solid var(--line); border-radius: var(--r-field);
    background: var(--field); color: inherit; font: inherit; font-size: var(--t-body);
    line-height: 1.45; resize: vertical;
  }
  /* "Open in WhatsApp" wrapped onto two lines beside Copy at 390px (the
     capture showed it); nowrap keeps each label on one line and flex-wrap
     drops Copy to its own row if there really is no room. */
  .whatsapp-actions { display: flex; flex-wrap: wrap; gap: var(--s-2); margin-top: var(--s-1); }
  /* The "Include" switches (M38). A fieldset carries the browser's default
     border and padding, both of which would box the switches off from the
     textarea they belong to — stripped, and the legend does the grouping
     visually as well as for a screen reader. */
  .whatsapp-options { border: 0; margin: var(--s-1) 0 0; padding: 0; }
  .whatsapp-options legend { padding: 0; color: var(--mut); font-size: var(--t-support); }
  /* Each switch is its own row: at 390px two of these side by side wrap
     mid-label, which reads as one long sentence with stray boxes in it. */
  .whatsapp-option { display: flex; align-items: center; gap: var(--s-1); margin-top: var(--s-0); font-size: var(--t-support); }
  /* Big enough to hit with a thumb — the browser default is around 13px. */
  .whatsapp-option input { margin: 0; flex: none; }
`;

/**
 * The result panel (M25): the candidate list while a result is open to
 * argument, and the locked result with its two confidence figures.
 *
 * All-new selectors, so nothing already on a page changes appearance by
 * adding this block. Deliberately not reusing .squad -- a candidate row is a
 * count and a control, not a person and two controls, and sharing the
 * selector would put this block into the ul.squad cascade collision that
 * SQUAD_STYLES_CSS and FORM_CSS already have.
 */
export const RESULT_CSS = `
  /* One raised card; everything inside it is ruled, never boxed (M67). */
  .result-workspace { margin-top: var(--s-4); padding: var(--s-3); border-radius: var(--r-card); background: var(--card-raised); }
  .result-workspace > h2 { margin-top: 0; }
  .result-workspace h2 { margin-bottom: var(--s-2); }
  .result-focus { margin: var(--s-3) 0 0; }
  .result-kicker { margin: 0 0 var(--s-1); font-size: var(--t-support); font-weight: 600; color: var(--mut); }
  .result-candidates { list-style: none; margin: var(--s-2) 0 0; padding: 0; display: grid; gap: var(--s-1); }
  .result-candidate {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--s-1) var(--s-3);
    padding: var(--s-2) 0; border-top: 1px solid var(--line);
  }
  .result-claim { font-weight: 600; }
  .result-backers { font-size: var(--t-support); color: var(--mut); }
  .result-yours { font-size: var(--t-support); color: var(--mut); }
  .result-candidate form { margin: 0 0 0 auto; }
  .result-candidate:first-child .result-claim { font-size: var(--t-lead); }
  .result-alternate { margin: var(--s-3) 0; border-top: 1px solid var(--line); padding-top: var(--s-3); }
  .result-alternate summary { min-height: 44px; display: flex; align-items: center; }
  .result-alternate form { margin-top: var(--s-3); }
  .result-final { font-size: var(--t-lead); font-weight: 600; margin: var(--s-1) 0 var(--s-0); }
  /* Two of these render back to back in the locked view -- "Result 2 of 2"
     then "Score 2 of 2" -- and margin: 0 on both left them touching with no
     line gap at all, which a capture at 390px (M25 Task 14) showed reading as
     one run-on line rather than two distinct figures. Only the second gets
     the gap: collapsing top margins would otherwise stack it against
     .result-final's own bottom margin above the first line, widening a space
     that was already right. */
  .result-confidence { font-size: var(--t-support); color: var(--mut); margin: 0; }
  .result-confidence + .result-confidence { margin-top: var(--s-0); }
  .result-note { font-size: var(--t-support); color: var(--mut); }
  .result-score { display: flex; flex-wrap: wrap; align-items: end; gap: var(--s-3); }
  .result-score label { display: grid; gap: var(--s-0); }
  /* Bare width only, before this fix -- every other text input on the site
     gets .field input's padding/background/radius, but these two aren't
     inside a .field, so a capture at 390px (M25 Task 14) showed a stock
     browser number box beside the app's own styled fields. Repeats
     .field input's declarations rather than adding the class to the
     markup: .field label also sets display: block, which would stack
     "Team A" above its input and break the side-by-side layout
     .result-score exists for. */
  .result-score input {
    width: 4.5rem; padding: var(--s-1) var(--s-2); font: inherit;
    color: var(--fg); background: var(--field);
    border: none; border-radius: var(--r-field);
  }
  /* A single class, not .danger-link plus a reset: a <button> and STYLES's
     .danger-link (colour and weight only, its only other user an <a>) would
     both land on this element at equal specificity, and STYLE_BLOCKS always
     emits RESULT_CSS after STYLES -- so any shorthand here (font, background,
     border) silently wins over a .danger-link longhand it never meant to
     touch. One class with no earlier block to collide with sidesteps that
     rather than relying on two blocks to keep composing correctly. */
  .result-withdraw {
    appearance: none; -webkit-appearance: none;
    background: none; border: none; padding: 0;
    font-family: inherit; font-size: var(--t-support); font-weight: 600;
    color: var(--danger); cursor: pointer; -webkit-tap-highlight-color: transparent;
  }
  /* The M68 ballot section: plain, after the result card, never
     a second raised card -- the score is what the page is for. */
  .potm { margin-top: var(--s-5); }
  .potm h2 { margin-bottom: var(--s-2); }
  .potm p { margin: 0 0 var(--s-2); }
  .potm-choices { display: grid; gap: var(--s-1); margin: 0 0 var(--s-3); border: none; padding: 0; }
  .potm-choices label { display: flex; align-items: center; gap: var(--s-2); min-height: 44px; }
  .potm-choices input { width: 1.1rem; height: 1.1rem; margin: 0; accent-color: var(--accent); }
  .potm-change > summary { min-height: 44px; display: flex; align-items: center; }
  .potm-change form { margin: var(--s-2) 0 var(--s-3); }
  .potm-winner { font-size: var(--t-lead); font-weight: 600; color: var(--fg); }
  .potm-note { font-size: var(--t-support); color: var(--mut); }
`;

/**
 * The freshness bar at the foot of the pages whose facts move under the
 * reader (M24): the age on the left, the Refresh link beside it.
 *
 * Support-sized muted text above a rule, deliberately the quietest thing on
 * the page — it is a reassurance, not a control, and the reload it describes
 * usually happens without anyone tapping. `--mut` on `--bg`, `--card` and
 * `--card-raised` all clear 4.5:1 (`test/views/contrast.test.ts`).
 *
 * All-new selectors, so nothing already on a page changes appearance by
 * adding this block. `.updated` was not reused: that is the privacy page's
 * "last updated" line for a document, a different thing that happens to
 * share a word.
 */
export const FRESHNESS_CSS = `
  .freshness {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--s-3);
    margin: var(--s-6) 0 0; padding-top: var(--s-3);
    border-top: 1px solid var(--line);
    font-size: var(--t-support); color: var(--mut);
  }
  /* Pushed to the end of the row on anything wider than a narrow phone, where
     the two sitting adjacent read as one sentence with a link in it. */
  .freshness-refresh { margin-left: auto; }
`;

/**
 * The player's auto-decline panel (M28), on the fixture pages and the game
 * page.
 *
 * A `<details>` when the switch is off, so a control most players will never
 * touch stays one quiet line under the answer buttons rather than a block of
 * radios competing with them; an always-open panel when it is on, because a
 * setting that is currently silencing a squad must never be something a
 * reader has to open a disclosure to find out about.
 *
 * All-new selectors, so adding this block changes nothing already on a page.
 * The radios and the checkbox are left to `FORM_CSS`, which every page that
 * renders this panel already loads.
 */
export const MUTE_CSS = `
  .mute { margin-top: var(--s-4); font-size: var(--t-support); }
  /* A summary on its own is ruled above and below, so it reads as a row. */
  .mute > summary {
    color: var(--fg); font-size: var(--t-body);
    border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
    -webkit-tap-highlight-color: transparent;
  }
  .mute-panel {
    margin-top: var(--s-3); padding: var(--s-3) var(--s-3);
    background: var(--card-raised); border-radius: var(--r-field);
  }
  /* The "it is on right now" state, which is never inside a disclosure. The
     left rule is the whole visual difference from the panel above: an amber
     edge reads as "something is deliberately switched on here" without
     borrowing .warn, whose colour belongs to the waitlist. */
  .mute-on {
    margin-top: var(--s-4); padding: var(--s-3) var(--s-3);
    background: var(--card-raised); border-radius: var(--r-field);
    border-left: 4px solid var(--accent);
    font-size: var(--t-support);
  }
  .mute-on p, .mute-panel p { margin: 0 0 var(--s-1); }
  .mute-on form, .mute-panel form { margin: 0; }
  .mute-legend { font-weight: 600; margin-bottom: var(--s-1); }
  .mute-durations { display: grid; gap: var(--s-1); margin: 0 0 var(--s-3); border: none; padding: 0; }
  .mute-durations label { display: flex; align-items: center; gap: var(--s-1); }
  /* The organiser's marker on a squad row — auto-declining (M28), or a
     legacy member whose email was never confirmed (M39, BR-52). A quiet
     pill rather than a colour on the name: the fact is about the member's
     answers or address, not about the member, and nothing here is a
     warning. --mut on --card-raised clears 4.5:1 (test/views/contrast.test.ts). */
  .member-muted, .member-unconfirmed {
    display: inline-block; padding: 0 var(--s-1);
    background: var(--card-raised); border-radius: var(--r-field);
    font-size: var(--t-support); color: var(--mut); white-space: nowrap;
  }
`;

/**
 * The reachability markers on an organiser's squad row (M33).
 *
 * Every selector here is new to this block — `.member-signals`, `.signal` and
 * `.signal-label` are rendered by `src/views/squad-signals.ts` and by nothing
 * else — so adding this block to a page changes nothing already on it. That
 * is the property `test/views/squad-signals.test.ts` pins, because the
 * cascade test can only see two blocks declaring the *same* selector and
 * would not notice a collision reached through a different one.
 */
export const SQUAD_SIGNALS_CSS = `
  /* Inline, inside the member's own span, rather than a grid item of its own:
     the row is a two-column grid whose second column is the Manage
     disclosure, and a third child would auto-place into whichever cell was
     free — the defect FORM_CSS's placement rules exist to prevent. Flowing
     with the name costs nothing and cannot move the controls. */
  .member-signals { display: inline-flex; gap: var(--s-0); margin-left: var(--s-1); vertical-align: middle; }
  .signal { display: inline-flex; align-items: center; }
  .signal svg { display: block; width: 1rem; height: 1rem; }
  /* Not a fault: a player reachable by email who has installed nothing is the
     ordinary state of most squads. --mut on --bg clears 4.5:1
     (test/views/contrast.test.ts). */
  .signal-quiet { color: var(--mut); }
  .signal-warn { color: var(--warn); }
  /* The words behind every icon. Clipped rather than hidden, because the
     hidden attribute and display: none take the text out of the accessibility
     tree too, and the label is the only thing a screen reader has here: a
     title attribute reaches a mouse and nothing else. */
  .signal-label {
    position: absolute; width: 1px; height: 1px; margin: 0; padding: 0;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0;
  }
  /* On the member's own page the words are the point (M52). The markers moved
     there because two of the four are true of almost every player, so on a
     squad row they were glyphs on every line with no legend; here there is one
     person and room to say what each one means. Un-clipping is scoped to this
     wrapper, so the row keeps the icons-only treatment it needs to stay a row.

     More specific than the clip above, so it wins wherever the blocks land in
     a page's cascade. */
  .signals-said .member-signals { display: flex; flex-direction: column; gap: var(--s-1); margin-left: 0; }
  .signals-said .signal { gap: var(--s-1); }
  .signals-said .signal-label {
    position: static; width: auto; height: auto; margin: 0;
    overflow: visible; clip-path: none; white-space: normal;
  }
`;

/**
 * The owner's invite-order editor and the fixture progress panel (M34).
 *
 * Named `INVITE_ORDER_CSS`, not `INVITE_CSS`: that name is taken by the
 * join-link page, and two blocks a letter apart styling unrelated screens is
 * how a rule ends up applying to the wrong one.
 *
 * Every colour is a token from `STYLES`, so `test/views/contrast.test.ts`
 * already covers the pairs and nothing here introduces a new one to floor.
 */
export const INVITE_ORDER_CSS = `
  .invite-sub { color: var(--mut); font-size: var(--t-support); margin: 0 0 var(--s-3); }
  .invite-box {
    background: var(--card-raised); border-radius: var(--r-card);
    padding: var(--s-2) var(--s-3); margin-bottom: var(--s-2);
  }
  .invite-cap { font-weight: 600; font-size: var(--t-support); margin: 0 0 var(--s-1); }
  .invite-empty { color: var(--mut); font-size: var(--t-support); margin: 0; }
  .invite-members { list-style: none; margin: 0; padding: 0; }
  .invite-members > li {
    display: flex; align-items: center; gap: var(--s-1);
    padding: var(--s-1) 0; border-bottom: 1px solid var(--line);
  }
  .invite-members > li:last-child { border-bottom: none; }
  /* Both given an explicit shrink budget and min-width: 0. Without it the
     select claims its widest option's width, the name is squeezed to whatever
     is left, and a two-word name wraps to one word per line. */
  .invite-name { flex: 1 1 40%; min-width: 0; }
  /* The size goes on the .select wrapper, never the select: the wrapper draws
     the chevron, and the transparent select must fill it for a tap on the
     chevron to open the list. Sized on the select, the select shrank to part
     of the wrapper and the chevron sat over dead space. */
  .invite-members .select { flex: 1 1 55%; min-width: 0; max-width: 60%; }
  .invite-select {
    width: 100%; font: inherit; font-size: var(--t-support); color: var(--fg);
    border: 1px solid var(--line); border-radius: var(--r-field);
    padding: var(--s-1) var(--s-2); min-height: 2.75rem; cursor: pointer;
  }
  .invite-move { display: flex; gap: var(--s-0); flex: none; width: calc(2 * 2.25rem + var(--s-0)); }
  .invite-move button {
    width: 2.25rem; height: 2.25rem; display: grid; place-items: center; cursor: pointer;
    border: 1px solid var(--line); border-radius: var(--r-field);
    background: var(--field); color: var(--fg); padding: 0;
  }
  .invite-move button:disabled { opacity: 0.35; cursor: default; }
  .invite-move-up .icon { transform: rotate(180deg); }
  .invite-ord { list-style: none; margin: 0; padding: 0; counter-reset: invite-tier; }
  .invite-ord > li {
    display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-1);
    padding: var(--s-1) 0; border-bottom: 1px solid var(--line);
  }
  .invite-ord > li:last-child { border-bottom: none; }
  .invite-ord > li::before {
    counter-increment: invite-tier; content: counter(invite-tier);
    font-variant-numeric: tabular-nums; font-size: var(--t-support); font-weight: 600;
    color: var(--mut); background: var(--field); border-radius: var(--r-pill);
    width: 1.5rem; height: 1.5rem; display: grid; place-items: center; flex: none;
  }
  .invite-implicit .invite-grp, .invite-implicit .invite-pinned { opacity: 0.72; }
  .invite-grp { flex: 1; }
  .invite-who { display: block; color: var(--mut); font-size: var(--t-support); }
  .invite-pinned { color: var(--mut); font-size: var(--t-support); white-space: nowrap; }
  .invite-remove {
    font: inherit; font-size: var(--t-support); cursor: pointer;
    border: 1px solid var(--line); border-radius: var(--r-pill);
    background: transparent; color: var(--danger); padding: var(--s-0) var(--s-2);
  }
  .invite-add { margin-top: var(--s-3); display: flex; align-items: end; gap: var(--s-1); flex-wrap: wrap; }
  .invite-add label { font-size: var(--t-support); color: var(--mut); display: block; width: 100%; }
  .invite-add input {
    flex: 1; font: inherit; border-radius: var(--r-field); border: 2px solid var(--line);
    background: var(--bg); color: var(--fg); padding: var(--s-1) var(--s-2); min-width: 8rem;
  }
  /* A full-width second line under the group, indented past the number badge
     and the move buttons so it starts under the group name. */
  .invite-when {
    flex-basis: 100%; display: flex; flex-direction: column; gap: var(--s-1);
    padding-left: calc(1.5rem + 4.5rem + var(--s-0) + 2 * var(--s-1));
    color: var(--mut); font-size: var(--t-support);
  }
  .invite-when-line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-0) var(--s-1); }
  .invite-hours {
    width: 4rem; font: inherit; font-size: var(--t-support); color: var(--fg);
    background: var(--field); border: 1px solid var(--line);
    border-radius: var(--r-field); padding: var(--s-0) var(--s-1);
  }
  .invite-choice { display: inline-flex; align-items: center; gap: var(--s-0); }
  .invite-choice input { accent-color: var(--accent); width: 1.1rem; height: 1.1rem; margin: 0; }
  .invite-note { color: var(--mut); font-size: var(--t-support); margin: 0 0 var(--s-1); }
  .invite-plan { list-style: none; margin: 0; padding: 0; }
  .invite-plan > li {
    display: flex; justify-content: space-between; align-items: baseline; gap: var(--s-2);
    padding: var(--s-1) 0; border-bottom: 1px solid var(--line); font-size: var(--t-support);
  }
  .invite-plan > li:last-child { border-bottom: none; }
  .invite-plan-name { font-weight: 600; }
  .invite-plan-when { text-align: right; font-variant-numeric: tabular-nums; }
  .invite-plan-late .invite-plan-when { color: var(--warn); font-weight: 600; }
  .invite-plan-kickoff { color: var(--mut); }
  .invite-actions { display: flex; flex-wrap: wrap; gap: var(--s-1); }
  .invite-progress { margin-top: var(--s-4); }
  .invite-progress h2 { font-family: inherit; font-weight: 600; line-height: 1.3; font-size: var(--t-body); margin: 0 0 var(--s-1); }
  .invite-states { list-style: none; margin: 0; padding: 0; }
  .invite-state {
    background: var(--card-raised); border-radius: var(--r-card);
    padding: var(--s-2) var(--s-2); margin-bottom: var(--s-1);
    border-left: 4px solid var(--line);
  }
  .invite-state-sent { border-left-color: var(--ok); }
  .invite-state-next { border-left-color: var(--wait); }
  .invite-state-held { opacity: 0.72; }
  .invite-state-top { display: flex; justify-content: space-between; align-items: baseline; gap: var(--s-1); }
  .invite-state-label { font-weight: 600; font-size: var(--t-support); }
  .invite-meter { display: block; margin-top: var(--s-0); color: var(--mut); font-size: var(--t-support); }
  .invite-badge {
    font-size: var(--t-support); padding: 0 var(--s-1);
    border-radius: var(--r-pill); white-space: nowrap;
  }
  .invite-badge-ok { background: var(--ok-bg); color: var(--ok-fg); }
  .invite-badge-wait { background: var(--warn-bg); color: var(--warn); }
  .invite-badge-idle { background: var(--field); color: var(--mut); }
`;

/**
 * The owner's notification matrix (M37) — `src/views/game-form.ts`.
 *
 * A table, not a `.switch-row` grid. The design mockup put each row on
 * `.switch-row`, whose `input { grid-row: 1 / span 2 }` held the tick beside
 * the label only while a row had exactly a label, a hint and a box; the first
 * row with a timing strip or an administrator note pushed every checkbox out
 * of its column. Table cells align by construction whatever a row carries.
 * Namespaced under `.notify-matrix` so nothing here ties a FORM_CSS selector;
 * test/views/game-form-notifications.test.ts pins the block order regardless.
 */
export const NOTIFY_MATRIX_CSS = `
  .notify-intro { margin: var(--s-0) 0 var(--s-3); color: var(--mut); font-size: var(--t-support); }
  table.notify-matrix {
    width: 100%; border-collapse: separate; border-spacing: 0; overflow: hidden;
    border-radius: var(--r-card); background: var(--card-raised);
  }
  table.notify-matrix th { text-align: center; font-size: var(--t-support); color: var(--mut); font-weight: 600; padding: 0 var(--s-1) var(--s-0); }
  table.notify-matrix th.notify-what { text-align: left; padding-left: 0; }
  table.notify-matrix td { padding: var(--s-3) var(--s-2); border-top: 1px solid var(--line); vertical-align: top; }
  table.notify-matrix tbody tr:first-child td { border-top: 0; }
  table.notify-matrix td.notify-what { padding-left: var(--s-3); }
  table.notify-matrix .notify-summary { display: block; margin-top: var(--s-0); font-size: var(--t-support); color: var(--mut); }
  /* Not one of the game form's optional sections, so none of their rule and margin. */
  .notify-timing-toggle { margin: 0; padding: 0; border: 0; }
  .notify-timing-toggle > summary { font-size: var(--t-support); color: var(--link); }
  table.notify-matrix td.notify-what { padding-right: var(--s-2); }
  table.notify-matrix .notify-label { display: block; font-weight: 600; }
  table.notify-matrix .hint { display: block; font-size: var(--t-support); color: var(--mut); }
  table.notify-matrix td.notify-cell { width: 76px; text-align: center; vertical-align: middle; }
  .notify-channel { display: none; font-size: var(--t-support); color: var(--mut); }
  table.notify-matrix label.channel-toggle { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px; cursor: pointer; }
  table.notify-matrix td.notify-none { color: var(--mut); }
  .notify-admin-off { margin: var(--s-0) 0 0; font-size: var(--t-support); color: var(--warn); }
  table.notify-matrix .notify-timing { display: flex; flex-wrap: wrap; gap: var(--s-2); margin-top: var(--s-1); }
  table.notify-matrix .notify-timing-field { display: flex; flex-direction: column; gap: var(--s-0); }
  table.notify-matrix .notify-timing label { font-weight: 400; font-size: var(--t-support); color: var(--mut); }
  /* The filled-field treatment .field input gives every other control, restated
     because these inputs sit in a table cell, not a .field. */
  table.notify-matrix .notify-timing input {
    max-width: 9rem; width: 100%; padding: var(--s-1) var(--s-2); font: inherit;
    color: var(--fg); background: var(--field); border: none; border-radius: var(--r-field);
  }
  table.notify-matrix .notify-timing .error { display: block; margin-top: var(--s-0); color: var(--warn); font-size: var(--t-support); }
  /* On a phone each message is a card: its title and timing, then one
     labelled pill per channel in a row beneath (M67). */
  @media (max-width: 40rem) {
    table.notify-matrix thead { display: none; }
    table.notify-matrix, table.notify-matrix tbody { display: block; width: 100%; }
    /* Rows are blocks here, so border-spacing no longer separates them. */
    table.notify-matrix tr {
      display: flex; flex-wrap: wrap; gap: var(--s-1); padding: var(--s-3);
      border-top: 1px solid var(--line);
    }
    table.notify-matrix tbody tr:first-child { border-top: 0; }
    /* The desktop cell rules are more specific than a bare td, so their
       width, edges and ground are undone at their own specificity. */
    table.notify-matrix td, table.notify-matrix td:first-child, table.notify-matrix td:last-child,
    table.notify-matrix td.notify-cell {
      display: block; width: auto; padding: 0; border: 0; border-radius: 0; background: none;
    }
    table.notify-matrix td.notify-what { flex-basis: 100%; }
    table.notify-matrix td.notify-none { display: none; }
    table.notify-matrix label.channel-toggle {
      gap: var(--s-1); padding: 0 var(--s-3) 0 var(--s-2); border-radius: var(--r-pill); background: var(--field);
    }
    .notify-channel { display: inline; font-size: var(--t-support); font-weight: 600; color: var(--fg); }
    table.notify-matrix .notify-timing { gap: var(--s-1); }
  }
`;

/** The administrator's notification grid (M37) — `src/views/admin-notifications.ts`. Namespaced under `.admin-notify`. */
export const ADMIN_NOTIFICATIONS_CSS = `
  table.admin-notify { width: 100%; border-collapse: collapse; margin: var(--s-1) 0 var(--s-4); }
  table.admin-notify th { text-align: center; font-size: var(--t-support); color: var(--mut); padding: var(--s-1) 0; }
  table.admin-notify th.notify-what { text-align: left; }
  table.admin-notify td { padding: var(--s-1) 0; border-top: 1px solid var(--line); vertical-align: middle; }
  table.admin-notify .notify-label { font-weight: 600; }
  table.admin-notify .hint { display: block; font-size: var(--t-support); color: var(--mut); }
  table.admin-notify td.notify-cell { width: 6rem; text-align: center; }
  table.admin-notify td.notify-cell form { display: inline; }
  table.admin-notify td.notify-none { color: var(--mut); }
`;

/**
 * The fixture timeline (M46) — one fixture's story as a list of moments.
 *
 * Every selector is `timeline-` prefixed, so this block collides with nothing
 * and its position in a page's `pageStyles` decides nothing. That is not tidy
 * naming for its own sake: `test/views/style-cascade.test.ts` can only see two
 * blocks declaring the *same* selector, so a block that reaches for a shared
 * one (`.name`, `.status`) buys a collision the enumeration cannot report.
 *
 * The time sits above its line rather than beside it. Beside it, the column a
 * timestamp needs at 390px ("Wednesday 2 September at 08:25") left the
 * sentence about four words wide, and every entry wrapped to four lines.
 */
export const TIMELINE_CSS = `
  .timeline-workspace {
    margin-top: var(--s-4); padding: var(--s-3) var(--s-3);
    border-radius: var(--r-card); background: var(--card-raised);
  }
  .timeline-workspace h2 { font-family: inherit; font-weight: 600; line-height: 1.3; margin: 0 0 var(--s-2); font-size: var(--t-body); }
  .timeline-note { color: var(--mut); font-size: var(--t-support); margin: 0 0 var(--s-3); }
  ol.timeline { list-style: none; margin: 0; padding: 0; }
  ol.timeline > li {
    padding: var(--s-2) 0 var(--s-2) var(--s-3);
    border-left: 2px solid var(--line);
  }
  ol.timeline > li:last-child { padding-bottom: 0; }
  /* The event leads (M52). Until then every entry printed its full date above
     the title, and entries sharing an instant — a sweep invites a whole squad
     in one second — stacked the same date three or four times over the events
     it was meant to place. The day is now a subhead over the entries it
     covers, and the row carries the clock time only, inline with who did it. */
  .timeline-day {
    font-family: inherit; font-weight: 600; line-height: 1.3; font-size: var(--t-body); color: var(--mut); font-weight: 600;
    margin: var(--s-4) 0 var(--s-0); padding-left: var(--s-3);
  }
  .timeline-day:first-of-type { margin-top: 0; }
  .timeline-what { display: block; color: var(--fg); font-weight: 600; }
  .timeline-who { display: block; font-size: var(--t-support); color: var(--mut); }
  /* Inline, not a block of its own: the time belongs with the attribution
     rather than above the event, and a dot separates them without a glyph
     that a screen reader would read out. */
  .timeline-when { margin-right: var(--s-1); font-variant-numeric: tabular-nums; }
  .timeline-when::after { content: " ·"; }
  .timeline-empty { color: var(--mut); }
  /* A dot per entry on the rail, so an entry attaches to the line instead of
     the line running unbroken behind all of them. */
  ol.timeline > li { position: relative; }
  ol.timeline > li::before {
    content: ""; position: absolute; left: -5px; top: 1.05rem;
    width: 8px; height: 8px; border-radius: 50%;
    background: var(--line);
  }
`;

/**
 * The dashboard's "Your record" table (M48).
 *
 * A table rather than the `.fixture-card` idiom the rest of the page uses,
 * because the point of this section is comparing four numbers down a column,
 * which cards cannot do. That brings the one risk cards avoid: at 390px a
 * five-column table with a game name in the first cell is exactly the thing
 * that pushes a page sideways, so the table lives in an `overflow-x: auto`
 * wrapper — the scroll happens inside `.record-scroll` and never on `body`.
 *
 * Every selector is namespaced under `.record`, so this block collides with
 * nothing and its position in `PAGE_STYLE_BLOCKS` is not load-bearing.
 */
export const RECORD_CSS = `
  .record-scroll { overflow-x: auto; margin-bottom: var(--s-3); }
  table.record { border-collapse: collapse; width: 100%; font-size: var(--t-body); }
  table.record th, table.record td {
    padding: var(--s-1) var(--s-1);
    border-bottom: 1px solid var(--line);
    text-align: left;
    white-space: nowrap;
  }
  table.record thead th { color: var(--mut); font-weight: normal; }
  /* No dotted underline: five of them across a header of single letters reads
     as damage rather than as an affordance. The title attribute still works. */
  table.record thead abbr { text-decoration: none; cursor: help; }
  table.record .count { text-align: right; font-variant-numeric: tabular-nums; }
  /* The game name is the only cell allowed to wrap: it is the one that can be
     long, and letting it wrap is what keeps the number columns on screen. */
  table.record .record-game { white-space: normal; width: 99%; }
  /* The total is separated by a rule as well as by weight: inheriting the last
     game row's bottom border left it looking like one more row set in bold. */
  table.record tfoot th, table.record tfoot td {
    font-weight: 600; border-bottom: none; border-top: 2px solid var(--line);
  }
  .record-note { color: var(--mut); font-size: var(--t-support); margin: 0 0 var(--s-3); }
`;

/**
 * The squad's "Standings" league table (M49), on both game pages.
 *
 * Eight columns is wider than `RECORD_CSS`'s six, and a player's name is
 * unbounded, so this one really can outgrow 390px — hence `.league-scroll`.
 * The scroll happens inside that wrapper and never on `body`, which is the
 * only property that matters: a page that slides sideways under a thumb is
 * broken, a table that does is a table.
 *
 * `position: sticky` on the player column keeps the name beside the numbers
 * when it does scroll. Without it, scrolling to Pts leaves eight anonymous
 * figures.
 *
 * Every selector is namespaced under `.league`, so this block collides with
 * nothing and its position in `PAGE_STYLE_BLOCKS` is not load-bearing.
 */
export const LEAGUE_CSS = `
  .league-scroll { overflow-x: auto; margin-bottom: var(--s-2); }
  table.league { border-collapse: collapse; width: 100%; font-size: var(--t-body); }
  table.league th, table.league td {
    padding: var(--s-1) var(--s-0);
    border-bottom: 1px solid var(--line);
    text-align: right;
    white-space: nowrap;
  }
  /* The vertical padding is on the cell for a plain heading and on the link
     for a sortable one, never both: the link carries the 44px tap floor the
     rest of the product's controls obey, and stacking the cell's own padding
     on top of that gave a header row 60px tall above 30px rows. */
  table.league thead th { color: var(--mut); font-weight: normal; padding-top: 0; padding-bottom: 0; }
  table.league thead abbr { text-decoration: none; cursor: help; }
  /* Sorting from the headings (M59). The link keeps the heading's muted
     colour rather than taking var(--link): eight link-blue headings above a
     table of numbers read as the loudest thing on the page, and the dotted
     underline is enough to say the word is a control. The column being sorted
     on is not a link at all — see sortableHeading in the view — so the full-strength
     colour marks it without a second mechanism. */
  table.league thead .sort-link {
    display: flex; align-items: center; min-height: 44px;
    color: inherit;
    text-decoration: underline dotted;
    text-decoration-color: var(--accent);
    text-underline-offset: 0.3em;
  }
  /* The link fills its cell, so it has to be told the alignment the cell
     already has: text-align does not reach a flex container's items. */
  table.league thead .count .sort-link { justify-content: flex-end; }
  table.league thead .league-player .sort-link { justify-content: flex-start; }
  /* A help cursor over something clickable is a lie about what a click does. */
  table.league thead .sort-link abbr { cursor: inherit; }
  table.league thead th[aria-sort] { color: var(--fg); }
  /* On the support step like every other size in the product — the scale is
     enumerated by test/views/layout.test.ts, and an em fraction here was its
     one exception. */
  table.league .sort-mark { width: 14px; height: 14px; margin-left: var(--s-0); }
  table.league .sort-mark.sort-up { transform: rotate(180deg); }
  /* The position column (M55). Sticky at the left edge with the name sticky
     directly after it: a rank that scrolls away from its own row is worse
     than none, and the two have to travel together. The 2rem offset on the
     name is this cell's own width, and the pair only works because the two
     numbers agree — box-sizing: border-box (set globally) is what makes the
     declared width the whole cell, padding included. */
  table.league .rank {
    text-align: left;
    position: sticky;
    left: 0;
    width: 2rem;
    background: var(--bg);
    padding-left: 0;
    color: var(--mut);
  }
  table.league .league-player {
    text-align: left;
    position: sticky;
    left: 2rem;
    background: var(--bg);
    padding-left: 0;
  }
  .league-name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* The cap is only for screens that need it. Uncapped at 390px, one long name
     pushed Points off the right edge behind a scroll nobody would think to
     try; capped everywhere, a name was clipped on a desktop with 300px going
     spare. The title attribute on the span carries the whole name either way. */
  @media (max-width: 40rem) {
    /* Six columns rather than eight leaves the name a good deal more room —
       the cap exists only to keep Pts on the screen, and 11rem still does. */
    .league-name { max-width: 11rem; }
    /* W, L and D step aside on a phone (M60). Each is one part of a record the
       columns beside them already summarise: Pts is W and D weighted, Win% is
       W over the games that settled, and P is the count they are parts of. So
       the four that stay — P, GD, Win%, Pts — are what the table is opened to
       read, and the three that go are the ones that can be worked back out.
       Until M60 this rule hid Win% instead, which kept the parts and dropped
       the summary. */
    table.league .record-col { display: none; }
    /* …except the one being sorted on, which must never be the column that is
       not there: a table ordered by an invisible number reads as unordered.
       One rule per column, and each is qualified by the table element so it
       outranks the hide above rather than merely following it. */
    table.league.sorted-won .col-won { display: table-cell; }
    table.league.sorted-lost .col-lost { display: table-cell; }
    table.league.sorted-drawn .col-drawn { display: table-cell; }
  }
  /* The viewer's own row is marked where it falls and never moved to the top —
     a table that reprints your row above the people above you is not a league
     table. That makes the strength of the mark the whole feature, and until
     M52 the mark was bold text alone: the rule beside it set the sticky cell's
     background to var(--bg), which .league-player already sets, so it changed
     nothing. The tint is restated on .league-player because that column is
     position: sticky and a transparent cell lets the scrolled numbers slide
     under the name. */
  table.league tbody tr.you { font-weight: 600; }
  table.league tbody tr.you td { border-top: 1px solid var(--fg); border-bottom: 1px solid var(--fg); }
  /* In a collapsed table the upper cell's bottom border wins the shared edge,
     so the row above has to draw the own row's top rule. */
  table.league tbody tr:has(+ tr.you) td { border-bottom-color: var(--fg); }
  .league-note { color: var(--mut); font-size: var(--t-support); margin: 0 0 var(--s-3); }
`;

/**
 * A wider column, for the two pages that are a working surface rather than
 * something to read (M55).
 *
 * The product runs at 30rem, and `FORM_CSS` widens the pages with real forms
 * to 40rem. Both are measures chosen for reading. The team picker and the
 * organiser's fixture page are neither: the picker is two drop columns side
 * by side, which at 40rem gives each side about 18rem to hold a full name and
 * a drag handle, and the fixture page is the longest page in the product —
 * measured at 3954px on a phone — most of whose length is a squad list one
 * name per row. On a laptop both were leaving several hundred pixels of empty
 * ground either side of a column that had run out of room.
 *
 * **Only above 64rem**, which is a laptop and not a tablet held upright.
 * Below it nothing changes, so the phone layout these two pages were actually
 * designed against is untouched.
 *
 * It must be listed *after* `FORM_CSS` in a page's `pageStyles`. A rule inside
 * a media query has no specificity bonus over the bare `main` rule it is
 * overriding — only source order separates them — and
 * `test/views/style-cascade.test.ts` cannot see this pair, because it compares
 * selector strings and a media-scoped selector carries its prelude. That is
 * what `test/views/wide-column.test.ts` is for.
 */
export const WIDE_COLUMN_CSS = `
  @media (min-width: 64rem) {
    main { max-width: 52rem; }
    /* The header comes too. layout()'s own comment on .site-header says it
       shares main's column so the name and the page content keep one left
       edge, and that is only true while the two widths agree — left behind at
       30rem it sits inset from the content by eleven rems of nothing. */
    .site-header { max-width: 52rem; }
  }
`;

/**
 * Payments (M70): the balances page, one player's payments, the setup list and
 * the section on the organiser's fixture page.
 *
 * Its own list class rather than `ul.squad`, whose row places a form in a
 * fixed grid cell: a second form there is painted over the first.
 */
export const PAYMENTS_CSS = `
  ul.pay-list { list-style: none; margin: var(--s-2) 0 0; padding: 0; border-top: 1px solid var(--line); }
  .pay-list li { border-bottom: 1px solid var(--line); }
  .pay-row {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center;
    gap: var(--s-0) var(--s-2); min-height: 52px; padding: var(--s-1) 0;
  }
  a.pay-row { color: inherit; text-decoration: none; }
  a.pay-row:hover .pay-name { text-decoration: underline; }
  .pay-name { display: block; color: var(--fg); font-weight: 600; overflow-wrap: anywhere; }
  .pay-detail { display: block; color: var(--mut); font-size: var(--t-support); overflow-wrap: anywhere; }
  .pay-amount { text-align: right; font-variant-numeric: tabular-nums; }
  .pay-amount.pay-owes { color: var(--fg); font-weight: 700; }
  .pay-end { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--s-1); }
  .pay-end form { margin: 0; }
  .pay-balance { margin-top: var(--s-2); font-size: var(--t-lead); font-weight: 700; color: var(--fg); }
  .pay-section { margin-top: var(--s-5); }
  /* The setup list's boxes. Narrow, so the name keeps the row; the ground and
     border are the ones .field gives every other input. */
  .pay-input {
    width: 6.5rem; min-height: 44px; padding: var(--s-1) var(--s-2);
    font: inherit; text-align: right; color: var(--fg); background: var(--field);
    border: 1px solid var(--line); border-radius: var(--r-field);
  }
  .pay-input[aria-invalid="true"] { border-color: var(--warn); }
`;

export const PAGE_STYLE_BLOCKS = [
  FIXTURE_STYLES_CSS,
  PRIVACY_STYLES_CSS,
  TEAM_PICKER_CSS,
  SQUAD_STYLES_CSS,
  DASHBOARD_STYLES_CSS,
  SIGNIN_STYLES_CSS,
  PASSKEY_STYLES_CSS,
  CANCEL_STYLES_CSS,
  FORM_CSS,
  OFFLINE_STYLES_CSS,
  INSTALL_STYLES_CSS,
  PUSH_STYLES_CSS,
  INVITE_CSS,
  ADMIN_ALLOWLIST_CSS,
  ADMIN_TOOLS_CSS,
  WHATSAPP_CSS,
  RESULT_CSS,
  FRESHNESS_CSS,
  MUTE_CSS,
  SQUAD_SIGNALS_CSS,
  INVITE_ORDER_CSS,
  NOTIFY_MATRIX_CSS,
  ADMIN_NOTIFICATIONS_CSS,
  TIMELINE_CSS,
  RECORD_CSS,
  LEAGUE_CSS,
  PAYMENTS_CSS,
  WIDE_COLUMN_CSS,
] as const;

export type PageStyleBlock = (typeof PAGE_STYLE_BLOCKS)[number];

/**
 * The complete set of `<style>` blocks the app can ever emit — `STYLES` plus
 * every page-specific block above. This is the one value a CSP's
 * `style-src` hashing should map over (see the module comment).
 */
export const STYLE_BLOCKS = [STYLES, ...PAGE_STYLE_BLOCKS] as const;
