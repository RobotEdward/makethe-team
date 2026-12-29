# Design system

What the app's visual system *is* today, read from source. The source of truth is the code:
tokens in the `STYLES` block of `src/views/layout.ts`, components in the exported blocks of
`src/views/styles.ts`. When this page and the code disagree, the code wins and this page is
wrong — fix it in the same commit.

Current as of 23 September 2026 (after M66).

## Character

Warm, plain and a little expressive. A cream ground, a burnt-orange accent, a chunky display
face for page titles, and big pill-shaped buttons a thumb can't miss. It is built for a phone
held in one hand on the way to a pitch, and for people who answer one email a week.

![A player's fixture page: display-face title, the answer block with its two pill buttons, the capacity bar and the squad as chips](../guide/images/respond-in.png)

## Tokens

All colour comes from custom properties on `:root`. Dark mode is `prefers-color-scheme: dark`
swapping the same names; there is no manual theme switch.

### Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#efe3cd` | `#221f1b` | Page ground |
| `--card-raised` | `#f9f4ed` | `#322d26` | The one raised surface: borderless cards — fixture cards, the answer block, workspaces, panels |
| `--field` | `#ebddc5` | `#3a342b` | Default button fill, inputs, segment tracks, muted badges |
| `--fg` | `#201e1d` | `#ede5d8` | Body text; also the "inverted" fill for a selected chip or side |
| `--mut` | `#645c50` | `#a89e8f` | Default paragraph colour, support text, captions |
| `--line` | `#d6c9b3` | `#3a352d` | Every 1px rule and border |
| `--accent` | `#c67139` (`THEME_COLOR`) | `#d98a55` | Primary buttons, focus rings, the current-nav underline |
| `--accent-fg` | `#fff7f0` | `#2a1608` | Text on an accent fill |
| `--link` | `#8c491a` | `#e0a878` | Links |
| `--ok` / `--ok-bg` / `--ok-fg` | `#8fa073` / `#e1eecc` / `#3d472b` | `#a3b585` / `#2c3320` / `#cfe0b0` | Confirmed or settled — status badges and the capacity fill only |
| `--warn` / `--warn-bg` | `#8a4c14` / `#ffe1d0` | `#f0b285` / `#43301f` | Needs attention — the waitlist, warnings, errors. Nothing else is peach |
| `--wait` / `--wait-fg` | `#f6a06b` / `#402310` | same | Short capacity, waiting |
| `--danger` / `--danger-fg` | `#a4321f` / `#fbfaf8` | `#e8705a` / `#1a0d0a` | Irreversible actions only |

| `--side-a` / `--side-a-bg` / `--side-a-fg` | `#4a6a8f` / `#dde5ee` / `#2c4560` | `#7d9cc0` / `#26303b` / `#b8cbe0` | Team side A (slate): dot, tile ground, text. Never a status |
| `--side-b` / `--side-b-bg` / `--side-b-fg` | `#8a4a78` / `#efdfe9` / `#5f2f52` | `#b77ca5` / `#3a2934` / `#e3bfd6` | Team side B (plum) |
| `--danger-bg` | `#f6dcd5` | `#3d1f19` | Tint behind danger text — the cancelled badge and banner, `.button.call-off` |

`THEME_COLOR` also feeds the `theme-color` meta tag and the web manifest. Contrast floors for
the important pairs, in both themes, are enforced by `test/views/contrast.test.ts`.

### Type

| Role | Face | Size token | Notes |
|---|---|---|---|
| Page title (`h1`) | Caprasimo 400 | `--t-title` 2rem | Line height 1.1, balanced wrapping, always `--fg` |
| Section heading (`h2`) | Caprasimo 400 | `--t-lead` 1.25rem | As above; 2rem above |
| Card and link titles, day labels, `h3` | Figtree 600 | the size each already uses | Fixture cards, past fixtures, timeline days, tool cards |
| Answer headline (`.viewer-headline`) | Figtree 700 | `--t-lead` | Identical on the dashboard card and every fixture page |
| Body | Figtree 400 | `--t-body` 1rem | Line height 1.6 |
| Support, captions, hints, eyebrows | Figtree | `--t-support` 0.875rem | Eyebrows ("Jump to", "Result so far") are sentence case, 600, `--mut` |
| Counts and scores | Figtree, `tabular-nums` | — | |
| Copyable text (`.copyable`) | IBM Plex Mono | — | The invite link. The only mono surface |

Four sizes and no others: `test/views/layout.test.ts` fails any `font-size` that is not a
`var(--t-*)`. `test/views/design-lint.test.ts` fails any uppercase transform or letter-spacing
above 0.02em, and any use of `--mono` outside `.copyable`. Titles are never coloured — the
danger button, not a red heading, says a page is destructive. Fonts load from Google Fonts with
`display=swap`; the CSP allows exactly `fonts.googleapis.com` and `fonts.gstatic.com`.

### Space, shape, layout

| Token | Value | | Token | Value |
|---|---|---|---|---|
| `--s-0` | 0.25rem (4px) | | | |
| `--s-1` | 0.5rem (8px) | | `--r-pill` | 999px — buttons, chips, badges, segments |
| `--s-2` | 0.75rem (12px) | | `--r-card` | 1.25rem — raised cards |
| `--s-3` | 1rem (16px) | | `--r-field` | 0.75rem — fields, tiles |
| `--s-4` | 1.5rem (24px) | | | |
| `--s-5` | 2rem (32px) | | | |
| `--s-6` | 2.5rem (40px) | | | |

`test/views/design-lint.test.ts` holds every margin, padding, gap and radius to these tokens
(M67).

- **Column:** `main` is 30rem; form and privacy pages widen it to 40rem; `WIDE_COLUMN_CSS`
  takes it to 52rem at ≥64rem. Body padding 2rem 1.25rem.
- **Spacing:** tokens only (table above). Label to input `--s-1`; paragraph to paragraph
  `--s-2`; field to field `--s-3`; prose to actions `--s-4`; section to section and title
  block to first section `--s-5`. `--s-0` (4px) is for control internals — track padding,
  chip and pill padding.
- **Radii:** the three `--r-*` tokens only, plus `50%` for dots. Two shapes are exempt by name
  in the lint: the checkbox's 6px corner and the offline page's app-icon silhouette.
- **Surfaces:** two grounds — `--bg` and `--card-raised` — plus `--field` for controls. Raised
  cards have no border and use `--r-card`. A card never contains another card: inside one,
  content is separated by `1px var(--line)` rules. The jump-to index and tool lists sit on
  `--bg` between rules, with no fill.
- **Borders:** `1px solid var(--line)`, nearly everywhere.
- **Shadow:** one — the update toast. Everything else is flat.
- **Breakpoints:** `min-width: 30rem` (answer buttons go side by side), `max-width: 40rem`
  (team picker, notification cards and Standings adapt), `min-width: 64rem` (wide column).

## Components

**One selected state.** Anything the viewer chose — an answer, a pressed segment, a picked
side, their own chip — is `--fg` fill with `--card-raised` text. Anything not chosen sits on
`--field`. The accent fill is reserved for the one committing action on a screen.

Each lives in a named, exported style block in `src/views/styles.ts` (or `STYLES` in
`layout.ts` for the global ones). A page only gets a block it lists in its `pageStyles`.

| Component | Classes | Block | What it is |
|---|---|---|---|
| Button | `.button` | `STYLES` | Full-width pill, 52px tall, `--field` fill, bold lead-size label, never wraps. Disabled: `--field` with `--mut` text |
| — compact | `.button.compact` | `STYLES` | 44px, content width, support size 600 — only for a control inline with what it acts on (Copy beside the invite link, Remove on a row, Dismiss, device Test/Remove, the update toast). No other sizes |
| — primary | `.button.primary` | `STYLES` | Accent fill. The one committing action in a task |
| — danger | `.button.danger` | `STYLES` | Danger fill. Irreversible actions only |
| — opens a danger page | `.button.call-off` | `FIXTURE_STYLES_CSS` | Danger text on the danger tint. A link to a confirmation page, on a page that also has accent buttons, where the danger fill may not go |
| — back out | `.keep-link` | — | The "No, keep it" link on a confirmation page: a plain full-width `.button` in the same `.actions` stack as the danger button, so both are one width |
| Actions | `.actions`, `.actions.pair` | `STYLES` | Buttons stack with an 8px gap, 24px below the prose above; `.pair` puts two side by side only when neither label wraps at 320px |
| Prose | `.prose` | `STYLES` | One point per paragraph, 12px apart — confirmation pages and explanations |
| — answer states | `.expected`, `.chosen-in`, `.chosen-waiting`, `.chosen-out`, `.quiet` | `FIXTURE_STYLES_CSS` | Unanswered: "I'm in" is accent-filled (`.expected`). Answered: the chosen button takes the selected state, with its tick, cross or waiting label |
| Answer block | `.answer` (`-going`, `-waiting`, `-closed`), `.viewer-headline`, `.responses` | `FIXTURE_STYLES_CSS` | The raised card holding "You're in." and the two buttons — never tinted; the headline and chosen button carry the state |
| Team sides | `.side-a` / `.side-b`, `.side-dot`, `.row-side`, `.team-column.side-*` | `STYLES`, `TEAM_PICKER_CSS` | A side is an 8px dot in `--side-*` and its name in `--side-*-fg`; the picker's side tiles sit on `--side-*-bg` |
| Status badge | `.status-badge.status-{confirmed,short,cancelled,open,played,scheduled}` | `FIXTURE_STYLES_CSS` | Pill naming a fixture's state in words, always a tint: confirmed `--ok-bg`, short `--warn-bg`, cancelled `--danger-bg`, open / played / scheduled `--field` |
| Cancelled banner | `.cancelled-banner`, `.cancelled-title`, `.cancelled-reason` | `FIXTURE_STYLES_CSS` | Full-width danger tint under the page heading of a fixture that is off, with the organiser's reason. Replaces the status badge there |
| Capacity bar | `.capacity .track .fill .count` | `FIXTURE_STYLES_CSS` | 6px groove plus "10 of 10 in · 2 waiting"; width from generated `.w-0`…`.w-100` classes |
| Chips | `.chip-{in,waitlisted,out,pending}`, `.chip-you` | `SQUAD_STYLES_CSS` | The squad as grouped pills: in on `--field`, waiting peach, out and no reply as outlines; yours takes the selected state |
| Squad rows | `ul.squad > li`, `.row-controls`, `.member-actions` | `FORM_CSS` (wins over `SQUAD_STYLES_CSS`) | The organiser's squad list: name left, controls right |
| Segmented control | `.segment .seg` (`.on`, `.out`), `.teams .sides` | `FORM_CSS`, `TEAM_PICKER_CSS` | In/Out per member, and A/B per player on the picker: a `--field` pill track of 44px segments; the pressed one takes the selected state. A second press on the picker's chosen side unpicks the player (script) |
| Fixture card | `.fixture-list .fixture-card` | `DASHBOARD_STYLES_CSS` | One upcoming or past fixture on the dashboard, account and past-fixtures pages |
| Form field | `.field` (+ `.error`, `.field-invalid`), `.row`, `.actions` | `FORM_CSS` | Label above input; `--field` ground, 1px line, 0.75rem radius |
| Switch row | `.switch-row` + `.hint` | `FORM_CSS` | A checkbox with a label and a hint beneath, 52px |
| Notices | `.nudge` (`.ok`), `.problem`, `.form-error`, `.read-only` | `STYLES` and page blocks | All on the peach ground (`.ok` on green). A note (`.nudge`) leads with an "i" and a `--warn` first line; a problem (`.problem`, `.form-error`) with a "!" and a `--danger` first line — told apart by icon and colour, not position. `.read-only` is the quiet "can't be changed" box |
| Icons | `icon(name)` → `svg.icon` | `STYLES` + sprite in `layout()` | tick, cross, chevron, alert, info: one inline sprite, 20px, 1.75px stroke, `currentColor`, always `aria-hidden` beside real text. Checkbox ticks, summary chevrons and notice marks are CSS-drawn |
| Links | `a.title-link`, `.fixture-card h2 a`, `a.fixture-card`, `.back-link a`, `.freshness-refresh`, `.sign-in-offer a` | `STYLES`, `DASHBOARD_STYLES_CSS` | Underlined only inside prose. A title that navigates is `--fg` 600 and underlines on hover or focus; a card with one destination is itself the link; a standalone utility link is `--link`, support size 600 |
| Jump-to index | `.fixture-index`, `.fixture-section` | `FIXTURE_STYLES_CSS` | The link strip at the top of the organiser's fixture page |
| Workspaces | `.team-workspace`, `.timeline-workspace`, `.result-workspace` | own blocks | A contained task on a long page |
| Result panel | `.result-workspace`, `.result-focus`, `.result-candidate`, `.result-alternate` | `RESULT_CSS` | One raised card: "Result so far", each candidate a ruled row with its backers, then the other-result disclosure |
| Player of the match | `.potm`, `.potm-choices`, `.potm-change`, `.potm-winner`, `.potm-note` | `RESULT_CSS` | A plain section under the result card, never a second card: radios, `Vote`, and the ballot behind a disclosure once voted |
| Tables | `table.record`, `table.league`, `table.notify-matrix` | `RECORD_CSS`, `LEAGUE_CSS`, `NOTIFY_MATRIX_CSS` | Your record; Standings (sticky columns, sortable); notification settings — one raised card, a ruled row per message with its timing as a summary line and a "Change timing" disclosure |
| Payment rows | `ul.pay-list`, `.pay-row`, `.pay-name`, `.pay-detail`, `.pay-amount` (`.pay-owes`), `.pay-end`, `.pay-input` | `PAYMENTS_CSS` | A ruled 52px row: name and support line left, amount and compact buttons right. What somebody owes is `--fg` 700 and always in words; no colour family means debt |
| Freshness bar | `.freshness`, `.freshness-refresh` | `FRESHNESS_CSS` | "Updated just now · Refresh" at the foot of live pages |
| Site header | `.site-header`, `nav a[aria-current=page]` | `STYLES` | Signed-in pages only |
| Disclosure | `summary` (every one) | `STYLES` | 44px row, 600 weight, a CSS-drawn chevron on the right that turns when open; no browser marker. A summary alone in a list is ruled above and below |
| Checkbox | `input[type="checkbox"]` | `STYLES` | 20px box, 6px radius, 1.5px `--mut` edge on `--card-raised`; checked is `--fg` with a drawn tick. Leads its label in `.switch-row` |
| Channel pill | `label.channel-toggle` | `NOTIFY_MATRIX_CSS` | On a phone, each notification channel is a 44px `--field` pill: checkbox, then the channel name |
| Select | `.select` wrapper | `STYLES` | Native select with the chevron drawn by the wrapper |
| Focus | `:focus-visible` | `STYLES` | One ring for everything: 2px `--accent`, 2px offset |

![The organiser's squad rows: each member's name with a Manage disclosure at the right](../guide/images/squad-controls.png)

![Your record, a table component: one row per game, and an explanatory note when there is an NR column](../guide/images/your-record.png)

## How styling is wired, and the rules the code enforces

These are not preferences; breaking them fails a test or silently breaks production.

- **Every `<style>` block must be registered.** `src/security/csp.ts` hashes exactly
  `STYLE_BLOCKS` into `style-src`. An unregistered block is dropped by the browser in
  production and every test still passes. `layout()`'s `pageStyles` is typed so an
  unregistered block fails to compile.
- **No `style="…"` attributes, ever.** The CSP is hash-only with no `style-src-attr`; an
  attribute is stripped. Use a class. Never add `'unsafe-inline'` or `'unsafe-hashes'`.
- **`pageStyles` order is cascade order.** `test/views/style-cascade.test.ts` fails on two
  blocks declaring the same selector unless one is named the intended winner and listed last.
  It cannot see two blocks styling one element through *different* selectors.
- **Font sizes come from the four `--t-*` tokens** (`test/views/layout.test.ts`).
- **Status badges draw from fixed token families** (`test/views/status-palette.test.ts`), and
  `status-short` must never look identical to `status-open`.
- **Contrast floors** for token pairs in both themes (`test/views/contrast.test.ts`).
- **A backtick inside a CSS comment in `styles.ts` ends the template literal**, and **comments
  in a style block ship to the browser** — don't quote UI copy in them.

Email templates (`src/notify/templates/`) are outside the page CSP and inline the light
palette as literal hex. They are copies of these tokens and can drift.
