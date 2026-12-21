# DESIGN.md

How my interfaces should look. Use this when building UI for me — site, desktop apps, dashboards, tools, social posts,
and native iOS.

The palette and the principles are shared; treatment and geometry scale to the surface. Keep the boundary strict so
rules for one surface do not leak into another:

- **Dashboards, desktop apps, and web tools** (`board-app`, `dashy`, Zed, Herdr, Ghostty, Tangled): calm Deep Sage dark
  UI. `void` chrome, `deep-greeny` reading wells, Precision Chamfer corners (`4px` / `6px` / `8px`), and Whisper Alpha
  Hairlines. No grain, no tape, no pure-white page grounds.
- **Editorial web** (`frytg.digital`): flush, calm Deep Sage dark ground with subtle chamfer corners, underlined text
  links, and one Instrument Serif pull quote.
- **Personal design, logos, and social posts** (Rough Deep Sage): a rougher, zine-like treatment on the same palette —
  `deep-greeny` or pure `white` ground, subtle grain, lowercase Geist Variable logos, real screenshots, and three
  explicit voices (Geist Bold, Instrument Serif italic, Geist Mono markdown).
- **Native iOS**: Apple Human Interface Guidelines (system chrome, grouped lists, continuous corners, 44pt targets) on
  the Deep Sage palette. Do not flatten an iPhone screen into a site.

Canonical implementations: [frytg.digital](https://github.com/frytg/frytg), [board-app](../board-app),
[dashy](https://github.com/frytg/dashy). Editor, terminal, and browser themes in this repo share the same Deep Sage
palette (Zed, Herdr, Ghostty, Vivaldi).

Design source (Figma file `"FRYTG Posts"`):

- **Apps, dashboards, and `frytg.digital`:** page `"Design Language 2027"` (`design system · combined`,
  `frytg.digital · homepage · decided`).
- **Personal design, social posts, and logos:** page `"Design Language 2027 q1 v2"` (`design system · q1 v2`,
  `logos · q1 v2`, `posts · q1 v2`).
- **History / explorations:** `"Design Language 2027 explo"` and `"Design Language 2027 history v1/v2/v3"`.

## Direction (December 2026 — Deep Sage)

The shared system evolved in December 2026 to **Deep Sage**, splitting surface rules cleanly between calm tools and
rougher personal/social design:

- `deep-greeny` (`#0C110B`) is the shared anchor across every surface: page ground on `frytg.digital`, primary reading
  well in Zed, Herdr, Ghostty, and Tangled, and the dark ground for social posts and logos.
- `void` (`#080B08`) replaces pure `#000000` for app chrome, sidebars, titlebars, and rails. Pure black is retired.
- Raised surfaces in apps and dashboards step quietly (`#131713` `surface`, `#1B201A` `raised`) instead of murky
  mid-greens (`#181D16`, `#293126`). Quiet alpha hairlines (`rgba(215, 226, 204, 0.12)` / `0.06` / `0.14`, solid
  fallback `#262D25`) define boundaries without shadows or loud outlines.
- UI secondary text drops from `fake-gray` (`#D7E2CC`) to `muted` (`#9FA99B`, 7.83:1 AAA on `#0C110B`) so titles and
  metadata separate cleanly in dense lists; `dim` (`#727F6E`, 4.52:1 AA) handles timestamps and gutters. `fake-gray`
  stays for long-form prose on `frytg.digital`.
- Subtle corner radii replace zero-radius slabs in apps and web: `4px` for chips/keycaps/inline code/photos, `6px` for
  controls and rows, `8px` for cards, panels, code blocks, and the freelance banner, `12px` for Figma board tiles,
  `rounded-full` for avatars, status dots, and count badges.
- Yellow and orange stay small accents in apps, dashboards, and web: a word, a link, a label, a 1px focus line, an
  unread dot. No yellow fills and no large yellow type on web or dashboards. In social posts, yellow is limited to
  small hand-made marks (tape, a solid loop on dark, or a highlighter on white); logos may use yellow as a ground.
- Buttons on the site are underlined text links.
- Instrument Serif is used sparingly in addition (a pull quote on the site, or subtitles, captions, and short asides
  in posts). Prefer Geist for Stories and primary lines. Never set a serif sentence in bold, and never use serif for UI
  chrome.
- Letter spacing never goes below `−2%` in social posts and logos (`−3%` floor in existing web/app stylesheets).
- iOS keeps its HIG structure; its section below still describes yellow fills for touch interaction.

Principles that hold across everything:

- Say one thing. One real thing and one line about it. A second idea is a second screen, slide, or section.
- Personal, not corporate. It should read like I wrote it. A builder's notebook, not a product page.
- Quiet by default. Loud type is a tool for a cover or an announcement, not the house voice.
- Real things only. Real photos, screenshots, numbers, and code. Never invent data to fill a layout.
- Inspiration is not replication. Take the feeling of a reference, never its stats, layouts, or brand marks.
- Rethink before you reskin. A new direction gets a new layout, not new colours on an old one.

## How it should feel

Modern and current — sharp, calm, high-contrast dark UI that reads state-of-the-art without looking trendy or
over-designed. Utilitarian editorial: a builder's notebook, not a marketing landing page. Confidence comes from clarity
and restraint, not glow, gradients, or chrome.

Dense tools stay scannable; long-form stays readable. Nothing cute, nothing skeuomorphic, nothing "AI brochure."
Gradients should mostly be avoided — flat color keeps the system simple.

## Vercel-like craft

Borrow composition discipline from [Vercel's design.md](https://vercel.com/design.md): precise, calm, direct,
evidence-led interfaces where the first viewport carries the argument and hierarchy beats decoration.

Apply that craft on _my_ palette. Web stays editorial and flush. iOS uses Apple's geometry — not Vercel's light/dark
product chrome, and not a clone of their report templates.

## Visual reference (wireframes)

![Deep Sage palette, corner geometry, and whisper alpha hairlines](./design/palette-and-geometry.svg)

![Deep Sage wireframes across Zed, Herdr, Board, and Tangled](./design/apps-wireframe.svg)

![frytg.digital editorial wireframe in Deep Sage](./design/site-wireframe.svg)

## Colors (Deep Sage)

| Name                         | Hex       | Role                                                                                                                              |
| ---------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `void`                       | `#080B08` | App chrome, sidebars, titlebars, rails. Replaces pure `#000000`                                                                   |
| `deep-greeny`                | `#0C110B` | Shared anchor: `frytg.digital` page ground and primary reading well (editor, terminal, canvas)                                    |
| `surface` (`dark-greeny`)    | `#131713` | Raised cards, panels, freelance banner, code blocks                                                                               |
| `raised` (`mid-dark-greeny`) | `#1B201A` | Controls, buttons, active rows, popovers                                                                                          |
| `edge`                       | `#262D25` | Solid hairline fallback when alpha is unsupported; selected rows in Board                                                         |
| `greeny`                     | `#394336` | Hover/focus edge, selection fill, text on light grounds                                                                           |
| `dim`                        | `#727F6E` | Timestamps, line-number gutters, tertiary meta (4.52:1 AA on `#0C110B`)                                                           |
| `sage`                       | `#8A9C81` | Data marks, keyboard cursor, and the pull quote. Not for body text                                                                |
| `muted`                      | `#9FA99B` | UI secondary text in dense apps (7.83:1 AAA on `#0C110B`)                                                                         |
| `fake-gray`                  | `#D7E2CC` | Long-form prose on `frytg.digital` (14.21:1 AAA on `#0C110B`)                                                                     |
| `off-off-white`              | `#DDD9C0` | Warm reading ink                                                                                                                  |
| `off-white`                  | `#ECEBE3` | Headings, primary text, bold lead-ins, link text (15.95:1 AAA on `#0C110B`). Type on dark only in posts (never a post background) |
| `yellow`                     | `#FFFF11` | Accent 1 — small signal in apps/web; tape, loops, white-ground highlighter in posts; allowed as logo ground                       |
| `orange`                     | `#F09139` | Accent 2 — rarer signal (warnings, freelance availability marker, small marks)                                                    |
| `white`                      | `#FFFFFF` | Hard contrast in UI; daytime ground in personal/social posts and logos                                                            |

Pure black (`#000000`) is retired as a background. Use `void` (`#080B08`) for app chrome and `deep-greeny` (`#0C110B`)
for pages and reading wells.

Semantic extras (`blue #6BC2FD`, `ready #6DE38B`, `review #BC96F4`, `red #FF958D`) exist for status in apps — not brand
accents, and not in posts or on the site.

Accent rules:

- Yellow marks the one thing to look at: the active nav item, the primary link of a pair, a 1px focus edge, an unread
  dot, or a single word/label.
- Orange is for a second, rarer signal, such as an availability marker or a warning. Never next to yellow in the same
  block.
- On web and dashboards, neither is used as a fill or for type larger than a label. A thin outline or underline is fine.
- In social posts, yellow stays small (tape, a solid loop on dark, or a highlighter over one key number on `#FFFFFF`
  white — never translucent yellow over dark green). Logos may use `#FFFF11` as a ground.

In Tailwind themes, `surface` and `raised` keep their CSS variable aliases `--color-dark-greeny` (`#131713`) and
`--color-mid-dark-greeny` (`#1B201A`) alongside `--color-void`, `--color-edge`, `--color-dim`, `--color-muted`, and
`--color-hairline*`. In Figma the variables are named `Void`, `DeepGreeny`, `DarkGreeny`, `MidDarkGreeny`, `Edge`,
`Greeny`, `Dim`, `Sage`, `Muted`, `FakeGrey`, `OffOffWhite`, `OffWhite`, `White`, `Yellow`, `Orangey`, `Hairline`,
`HairlineSubtle`, and `HairlineControl`.

## Shapes (Precision Chamfer)

- `4px`: chips, keycaps, tags, inline code, and photos on `frytg.digital`.
- `6px`: inputs, buttons, segmented controls, list and sidebar rows.
- `8px`: cards, panels, code blocks, and the freelance banner on `frytg.digital`.
- `12px`: Figma design system board tiles.
- `rounded-full`: avatars, status dots, and count badges only.
- Social posts: the outer frame itself is always square-cornered (`0px`), because it gets posted that way. A panel or
  paper note inside a post may be rounded or slightly tilted.
- iOS: do not apply these radii; use the system continuous radii in [iOS](#ios).

## Borders & Dividers (Whisper Alpha Hairlines)

No box shadows. Depth comes from calm surface steps plus tinted alpha hairlines derived from `fake-gray` (`#D7E2CC`):

- Outer cards, panels, and section hairlines: `rgba(215, 226, 204, 0.12)` (solid fallback: `edge` `#262D25`).
- Inner row dividers: `rgba(215, 226, 204, 0.06)`, inset `16px` from the panel edge.
- Controls and inputs: `rgba(215, 226, 204, 0.14)` (hover/active: `greeny` `#394336`).
- Focus: `1px` `yellow` (`#FFFF11`) outline, without glow or layout shift.

## Type

Three families, one job each:

- **Sans** — `Geist` (Variable) for dashboards, personal design, logos, and social posts (`Geist Bold` for loud
  headlines, logos, and one-liners). `Inter` remains on `frytg.digital` and Obsidian until migrated. iOS uses `SF Pro`.
- **Instrument Serif** — used sparingly in addition: a pull quote on the site, or subtitles, short captions, and asides
  in posts (italic). Prefer `Geist` for Stories and primary lines. Never set a sentence in bold; never use serif for
  body text, UI, or headings in tools.
- **Geist Mono** — lowercase handles, paths, addresses, counts, timestamps, real code, and markdown-typed posts (`#`,
  `-`, `>`, `+` are part of the text). Never small-caps `SOURCE · DATE` eyebrows or footers in posts.

Rules:

- One line of text, one colour.
- Letter spacing never goes below `−2%` in social posts and logos (`−3%` floor in existing web/app stylesheets).
- Prefer weight and size for hierarchy. Lowercase headings stay.
- Dates read `dec 4th`: month first, the day as you would say it.
- Break lines by hand where it matters. No word or emoji alone on a line.

Site sizes (desktop): greeting 52 px semibold, intro line 34 px regular, section headings 26 to 34 px semibold, body
18 px at 1.65, pull quote 64 px serif. Scale down on small screens; body stays at 16 px or more.

Long-form: comfortable body, generous reading measure. Dense tools: override down to smaller sizes locally — don't
import blog margins into a control panel.

## Interaction

- Rest: transparent / quiet, or `surface` / `raised` with a whisper hairline.
- Links: underlined text. In a pair, the primary link is yellow and the secondary is off-white. No boxes, fills, pills,
  or arrows.
- Hover and focus: a thicker underline or yellow text; keyboard focus draws a visible `yellow` outline.
- Selection and active rows: `edge` (`#262D25`) or `greeny` (`#394336`) background with off-white text, or yellow text
  alone. No yellow fill on web.
- Nav: text-first; colour carries state. The active item is yellow text. dashy uses muted → white → yellow text with a
  sticky blurred bar. iOS uses system nav and tabs. Same family, different density.

## The site (frytg.digital)

The decided homepage keeps the existing structure and copy and applies Deep Sage:

- Name left, links right. A left-aligned greeting and a large intro line. Two underlined text links under it.
- Sections separated by a `1px` whisper hairline (`rgba(215, 226, 204, 0.12)`). Some have the heading in a left column
  and a bulleted list on the right; others run full width. Lists start each item with a bold lead-in.
- Content column about 1000 px on desktop. Photos use a `4px` radius.
- The pull quote is the only serif on the page, in `sage`.
- The freelance banner and code blocks sit on `surface` (`#131713`) with `8px` corners and a `1px` whisper hairline; the
  banner's mono marker stays in `orange`.
- Fonts are self-hosted. No third-party requests are added.

## Personal design, logos & social posts (Rough Deep Sage)

This profile applies only to personal visual design, logos, and social posts (Figma page `"Design Language 2027 q1 v2"`).
Do not import grain, tape, rotated prints, or pure-white grounds into dashboards, apps, or `frytg.digital`.

### Feel & ground

- Rougher and made by hand: cut, taped, photocopied, never over-polished. Quirky beats tidy; if a layout starts looking
  like a template, rough it up or drop it.
- Ground is strictly `deep-greeny` (`#0C110B`) or pure `white` (`#FFFFFF`), nothing in between. `off-white` (`#ECEBE3`)
  is for type on dark only and never a post background.
- Grain stays subtle: a light paper tooth (in Figma, monotone noise around `0.045`–`0.055` opacity, `0.45` density,
  `1.0` size), never dusty grey.
- Yellow stays small in posts: tape (used as an occasional accent, not stamped on every photo), a solid hand-drawn loop
  on dark, or a highlighter over one key number on `#FFFFFF` white. Never put translucent yellow highlighter over dark
  green.

### Logos

- Lowercase `Geist` (Variable, Bold, `−2%` tracking, `96%` line-height on two-line marks) for `frytg digital`,
  `be original.`, and `dashy`.
- Three square grounds per mark: `white` (`#FFFFFF` + `#0C110B` type), `deep` (`#0C110B` + `#ECEBE3` type), and
  `yellow` (`#FFFF11` + `#0C110B` type). Older italic/caps variants are retired.

### Formats & moves

- Formats: Story `1080 × 1920` (prefer `Geist`; nothing to read in the top `250 px` or bottom `340 px`), Square `1080 × 1080`
  (Mastodon and Bluesky), Carousel `1080 × 1440` (one visual style per carousel; group photos from the same shoot
  together), Slide `1920 × 1080` (code demos and widescreen posts). Outer frame stays square-cornered (`0px`).
- **Loud divider:** one or two caps words (`Geist Bold`) over a photo, optionally touching or cropped by the edge, never
  unreadable. Never crop numbers.
- **Running line:** one short line on top and one photo (raw or bordered, a few degrees off; tape is optional, not a
  default).
- **Evidence stack:** real prints and real screenshots piled up and taped down.
- **Receipt:** one real unedited screenshot (CLI, PR diff, live demo, race split) placed straight on `#0C110B` (no paper
  border, no tape) with one `Instrument Serif` line and, only when useful, a real lowercase path or handle.
- **Cross-post:** straight (`0°`) real post print with real profile avatar, one key word highlighted on white, optional
  `Instrument Serif` `*aside.` and lowercase profile path.
- **Quiet / split:** full-bleed `0°` photos, `10 px` `#0C110B` straight splits (50/50 or 3-photo) or flush right-edge
  insets, zero tape or borders, and one uniform small `Instrument Serif` Italic caption style (bottom-left over a subtle
  bottom fade, or centered whisper overlay).
- **Code demo:** recessed `8 px` Void (`#080B08`) well on `#0C110B`, one yellow-edged highlighted line anchored to a
  right-hand `Instrument Serif` Italic marginalia aside — no macOS traffic lights or `ray.so` crosshair clones.
- **Text-only:** `Markdown` (typed with `#`, `-`, `>`, `+`), `Diff` (planned vs happened; use `greeny` `#394336` for `-`
  lines on white so contrast stays AAA, never low-contrast `sage`), and `Subtitled still`.
- **The map:** packed photo scraps with the current topic looped by hand — reserved for quarterly or half-year covers,
  not weekly posts.
- A screenshot keeps its own look and is cropped, not redrawn. Footnotes and context use a lowercase `Instrument Serif`
  `*aside.` or a real lowercase handle/path, never an `ALL CAPS · DATE` tag.

### Never (social posts)

- Off-white backgrounds, bold sentence subtitles, or two colours in one line of text.
- Mixing multiple slide styles inside one carousel, or splitting one shoot across non-adjacent slides.
- Corporate outro slides (`THE END`), fake fitness/metric template widgets, or macOS traffic lights on code slides.
- Props that pretend: postcards, tickets, or fake redrawn receipts.
- Words split across slides, cropped numbers, or unreadable cut-off words.
- Eyebrow labels, `ALL CAPS · DATE` metadata footers, slide counters, decorative chips, invented numbers, or fake
  screenshots.
- Low-contrast `sage` on white, or translucent yellow highlighter on dark.

## Do / don't

Do: respect the surface boundary (calm Deep Sage UI for apps, dashboards, and web; Rough Deep Sage for social posts and
logos; HIG for iOS). In apps and web, keep `void` chrome and `deep-greeny` reading wells, separate titles (`off-white`)
from UI meta (`muted`) and timestamps (`dim`), use `4px`/`6px`/`8px` Precision Chamfer corners and whisper alpha
hairlines, keep yellow and orange small, and use underlined text links.

Don't (apps, dashboards, and web): pure black (`#000000`) backgrounds, murky mid-grey slabs, purple-on-white themes,
cream brochure looks, serif body text, pure-white page backgrounds, grain or tape effects, pill CTAs, filled yellow
buttons on web, drop shadows, decorative gradients, extra accent colors, or generic SaaS card grids when a flat list
would do.

Also don't, because they read as generated design: numbered sections, small labels above every heading, a centred hero
with two pills, arrows after links, status dots and badges for decoration, icon tiles, stat widgets copied from another
product, or rounded outer frames on posts.

On iOS, also don't: radius-0 settings rows, custom tab bars, or `systemBackground` black leaking next to the canvas.

## iOS

Same names, same yellow-for-interaction rule, same refusal of glow and brochure chrome. Different structure. An iOS app
should feel like a current Apple app that happens to live on the green canvas — not a port of frytg.digital.

Follow [Apple's Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/). When this
file and HIG disagree on controls, layout, or chrome, HIG wins. This file still owns colour and tone.

### Platform

- SwiftUI. Default chrome is `NavigationStack` plus the system tab bar (`TabView` / `Tab`) on iPhone and iPad. Same
  binary; compact vs regular is padding and type, not a different shell.
- A sidebar (`NavigationSplitView`) is only for complex, multi-section apps with a persistent source list. Two or three
  top-level screens stay on tabs. Do not add a sidebar because the device is an iPad.
- Settings-style screens: inset grouped `List`, large title, section headers and footers. Destructive actions use a
  confirmation dialog and system red.
- Binary preferences are toggles, not a two-segment picker. Use a picker when there are three or more choices.
- SF Symbols for tab and nav icons. Short tab labels.
- Hit targets at least 44pt. Primary controls stay put — reserve space for secondary chrome so it fades in instead of
  shifting the layout. Docks use `safeAreaInset`.
- VoiceOver labels on controls; don't hide a disabled primary button. Honour Reduce Motion: no bounce-for-delight.

### Surfaces

`preferredColorScheme(.dark)` and `UIUserInterfaceStyle: Dark`. Never let system dark black (`systemBackground`) show
through.

- `deep-greeny` (`#0C110B`) or `surface` (`#131713`) — window, nav, tab bar, grouped-list page
- `raised` (`#1B201A`) — inset-grouped rows (the iOS secondary-grouped lift)
- `yellow` — tint, selected, pressed, prominent fill. There is no hover on iPhone.
- `deep-greeny` / `greeny` — text on yellow, hairlines
- `orange` — warning / thermal / permission, not a second brand
- `off-white` / `off-off-white` — labels and reading; `muted` (`#9FA99B`) for secondary

Paint the screen (`containerBackground`, list `scrollContentBackground(.hidden)`, row fills). Do not set
`UIView.appearance().backgroundColor` or a global `UITableViewCell` background — those square off grouped cells and leak
into alerts.

### Shapes (iOS)

Use system continuous corners. Typical radii: **10** grouped list (and sidebar highlight if you have one), **12**
buttons and standalone rows, **24** a large primary control. Capsules only for avatars, status dots, and count badges —
not for settings rows or CTAs.

- Inset-grouped sections are one card: first row rounds the top, last row the bottom, middle rows are square.
- `listRowBackground` with a plain colour lets the list clip. If you draw the card yourself, use
  `UnevenRoundedRectangle` from the row index — first / middle / last / only.
- Do not use `ContainerRelativeShape` as a section-wide row background. It stamps the section card onto every row (a
  stray bottom-right corner on a middle row).
- If a sidebar exists: selection is a 10pt continuous rounded rect, inset (~8pt horizontal), yellow fill + `greeny` text.
  Unselected rows are clear, not a full-bleed rectangle.
- Nav and tab bars stay system chrome on the canvas: opaque, no shadow, yellow tint, muted unselected tab items. Don't
  replace them with a flush custom bar.

### Type

SF Pro (system sans). Mono for counts, paths, timestamps, hardware shortcuts. No Inter, Geist, or serif display — those
are site/dashboard. Weight and size for hierarchy; lowercase titles are fine where the product already uses them.

### Controls

- Rest: quiet, transparent or grouped-row fill.
- Pressed: yellow text, or yellow fill + `greeny` text.
- Selected: yellow + `greeny`, or a yellow checkmark on a grouped row.
- Disabled: opacity, still in the tree for VoiceOver.
- Text fields: `.plain` on the canvas; caret is yellow. Don't ship the default dark rounded field.
- Segmented controls (3+ options): yellow selected segment, `greeny` selected title.
- Prominent onboarding actions: 50pt-min filled button, 12pt continuous, yellow + `greeny`. Back stays a text button.

### Do / don't (iOS)

Do: native lists and tabs; reserved layout so the primary control never jumps; name the same colours; keep yellow for
interaction only.

Don't: restyle Settings into a web tool; square primary controls against rounded lists; glow or drop shadows on the main
action; serif "editorial" titles; extra accents; cards-on-cards.
