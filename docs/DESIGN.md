# DESIGN.md

How my interfaces should look. Use this when building UI for me — site, desktop apps, dashboards, tools, social posts,
and native iOS.

The palette and the feel are shared. Geometry scales to the surface: web stays flush and editorial with subtle chamfer
corners (`4px` / `6px` / `8px`), desktop apps sit on `void` chrome with `deep-greeny` reading wells and whisper alpha
hairlines, social posts stay square-framed, and iOS follows Apple's Human Interface Guidelines (system chrome, grouped
lists, continuous corners, 44pt targets). Do not flatten an iPhone screen into a site.

Canonical implementations: [frytg.digital](https://github.com/frytg/frytg), [board-app](../board-app),
[dashy](https://github.com/frytg/dashy). Editor, terminal, and browser themes in this repo share the same Deep Sage
palette (Zed, Herdr, Ghostty, Vivaldi).

Design source: the Figma file "FRYTG Posts", page "Design Language 2027". The board `design system · combined`,
`frytg.digital · homepage · decided`, and `logos · square · deep sage` are current. Superseded explorations live on
`Design Language 2027 history v1` and `Design Language 2027 history v2`.

## Direction (December 2026 — Deep Sage)

The system evolved in December 2026 to **Deep Sage** (A+B hybrid palette, Precision Chamfer corners, and Whisper Alpha
Hairlines):

- `deep-greeny` (`#0C110B`) is the shared anchor: page ground on `frytg.digital` and primary reading well in Zed, Herdr,
  Ghostty, and Tangled.
- `void` (`#080B08`) replaces pure `#000000` for app chrome, sidebars, titlebars, and rails. Pure black is retired.
- Raised surfaces step quietly (`#131713` `surface`, `#1B201A` `raised`) instead of murky mid-greens (`#181D16`,
  `#293126`). Quiet alpha hairlines (`rgba(215, 226, 204, 0.12)` / `0.06` / `0.14`, solid fallback `#262D25`) define
  boundaries without shadows or loud outlines.
- UI secondary text drops from `fake-gray` (`#D7E2CC`) to `muted` (`#9FA99B`, 7.83:1 AAA on `#0C110B`) so titles and
  metadata separate cleanly in dense lists; `dim` (`#727F6E`, 4.52:1 AA) handles timestamps and gutters. `fake-gray`
  stays for long-form prose on `frytg.digital`.
- Subtle corner radii replace zero-radius slabs: `4px` for chips/keycaps/inline code/photos, `6px` for controls and
  rows, `8px` for cards, panels, code blocks, and the freelance banner, `12px` for Figma board tiles, `rounded-full` for
  avatars, status dots, and count badges.
- Yellow and orange stay small accents: a word, a link, a label, a 1px focus line, an unread dot. No yellow fills and no
  large yellow type on web, dashboards, or posts.
- Buttons on the site are underlined text links.
- Instrument Serif is allowed for one job: what is said out loud, such as a pull quote or a post title on a photo.
- Letter spacing never goes below −3%.
- iOS is unchanged for now; its section still describes yellow fills and has not been reviewed against this direction.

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

| Name                         | Hex       | Role                                                                                                 |
| ---------------------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| `void`                       | `#080B08` | App chrome, sidebars, titlebars, rails. Replaces pure `#000000`                                      |
| `deep-greeny`                | `#0C110B` | Shared anchor: `frytg.digital` page ground and primary reading well (editor, terminal, canvas)       |
| `surface` (`dark-greeny`)    | `#131713` | Raised cards, panels, freelance banner, code blocks                                                  |
| `raised` (`mid-dark-greeny`) | `#1B201A` | Controls, buttons, active rows, popovers                                                             |
| `edge`                       | `#262D25` | Solid hairline fallback when alpha is unsupported; selected rows in Board                            |
| `greeny`                     | `#394336` | Hover/focus edge, selection fill, text on light grounds                                              |
| `dim`                        | `#727F6E` | Timestamps, line-number gutters, tertiary meta (4.52:1 AA on `#0C110B`)                              |
| `sage`                       | `#8A9C81` | Data marks, keyboard cursor, and the pull quote. Not for body text                                   |
| `muted`                      | `#9FA99B` | UI secondary text in dense apps (7.83:1 AAA on `#0C110B`)                                            |
| `fake-gray`                  | `#D7E2CC` | Long-form prose on `frytg.digital` (14.21:1 AAA on `#0C110B`)                                        |
| `off-off-white`              | `#DDD9C0` | Warm reading ink                                                                                     |
| `off-white`                  | `#ECEBE3` | Headings, primary text, bold lead-ins, link text (15.95:1 AAA on `#0C110B`). Daytime ground in posts |
| `yellow`                     | `#FFFF11` | Accent 1 — small signal only (active nav, focus, unread dots, 2px active rail)                       |
| `orange`                     | `#F09139` | Accent 2 — rarer signal (warnings, freelance availability marker)                                    |
| `white`                      | `#FFFFFF` | Hard contrast only, use sparsely                                                                     |

Pure black (`#000000`) is retired as a background. Use `void` (`#080B08`) for app chrome and `deep-greeny` (`#0C110B`)
for pages and reading wells.

Semantic extras (`blue #6BC2FD`, `ready #6DE38B`, `review #BC96F4`, `red #FF958D`) exist for status in apps — not brand
accents, and not in posts or on the site.

Accent rules:

- Yellow marks the one thing to look at: the active nav item, the primary link of a pair, a 1px focus edge, an unread
  dot, or a single word/label.
- Orange is for a second, rarer signal, such as an availability marker or a warning. Never next to yellow in the same
  block.
- Neither is used as a fill or for type larger than a label on web or posts. A thin outline or underline is fine.

In Tailwind themes, `surface` and `raised` keep their CSS variable aliases `--color-dark-greeny` (`#131713`) and
`--color-mid-dark-greeny` (`#1B201A`) alongside `--color-void`, `--color-edge`, `--color-dim`, `--color-muted`, and
`--color-hairline*`. In Figma the variables are named `Void`, `DeepGreeny`, `DarkGreeny`, `MidDarkGreeny`, `Edge`,
`Greeny`, `Dim`, `Sage`, `Muted`, `FakeGrey`, `OffOffWhite`, `OffWhite`, `Yellow`, `Orangey`, `Hairline`,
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

- Inter — everything by default. Semibold for headings and bold lead-ins, regular for body. Dashboard: Geist Sans in the
  same roles. iOS: SF Pro.
- Instrument Serif — what is said out loud: a pull quote on the site, a title on a photo, or an aside in a post. Never
  for body text, UI, or headings in tools.
- Geist Mono — handles, paths, addresses, counts, timestamps, real code. In posts also small capital labels.

Rules:

- Letter spacing never goes below −3%.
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

## Social posts

- Formats: story 1080 × 1920, post 1080 × 1440, square 1080 × 1080. In a story nothing to read sits in the top 250 px or
  the bottom 340 px.
- Margin 56 px on every side. Distances come from one scale: 16, 24, 40, 64, 96.
- One ground per post: a photo if there is one, `deep-greeny` if not, `off-white` for a daytime slide.
- One line: a sentence at 48 px, or one to three loud words at 144 px or fit to the width. Nothing smaller than 32 px.
- One extra or none: a real chart, a screenshot, a second photo, or a paper note.
- A screenshot keeps its own look and is cropped, not redrawn. A chart is redrawn only from real data, with square marks
  in the green scale.
- A shared post shows avatar, name, handle, the words, and a source line such as `posted on mastodon · dec 4th`.
- Lowercase, ending with a plain period.

## Do / don't

Do: keep the Deep Sage green canvas (`void` chrome, `deep-greeny` reading well); separate titles (`off-white`) from UI
meta (`muted`) and timestamps (`dim`); use `4px`/`6px`/`8px` Precision Chamfer corners and whisper alpha hairlines; keep
yellow and orange small; stay editorial and flush on the web; use underlined text links; use pure `white` sparingly.

Don't: pure black (`#000000`) backgrounds, murky mid-grey slabs, purple-on-white themes, cream brochure looks, serif
body text, pure-white page backgrounds, pill CTAs, filled yellow buttons on web, drop shadows, decorative gradients,
extra accent colors, or generic SaaS card grids when a flat list would do.

Also don't, because they read as generated design: numbered sections, small labels above every heading, a centred hero
with two pills, arrows after links, status dots and badges for decoration, icon tiles, stat widgets copied from another
product, or rounded frames on posts.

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
