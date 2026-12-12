# DESIGN.md

How my interfaces should look. Use this when building UI for me — site, dashboard, tools, social posts, and native iOS.

The palette and the feel are shared. Geometry is not. Web and dashboards stay flush on the green canvas. Social posts are square-framed images. iOS follows Apple’s Human Interface Guidelines: system chrome, grouped lists, continuous corners, 44pt targets. Do not flatten an iPhone screen into a site.

Canonical implementations: [frytg.digital](https://github.com/frytg/frytg), [dashy](https://github.com/frytg/dashy). Editor and terminal themes in this repo share the same palette (Zed / Ghostty / herdr “Dark Greeny”).

Design source: the Figma file “FRYTG Posts”, page “Design Language 2027”. The board `design system · combined` and the frame `frytg.digital · homepage · decided` are current. Everything under “history.” on that page is superseded.

## Direction (December 2026)

The base moved in December 2026. What changed against the earlier version of this file:

- The page ground is now `deep-greeny`, one step darker than `dark-greeny`. Never pure black.
- Yellow and orange are accents in small amounts: a word, a link, a label, a thin line. No yellow fills and no large yellow type on web, dashboards, or posts.
- Buttons on the site become underlined text links.
- A serif (Instrument Serif) is allowed for one job: what is said out loud, such as a pull quote or a post title on a photo.
- Letter spacing never goes below −3%.
- Social posts are part of the system and have their own section.
- iOS is unchanged for now. Its section still describes yellow fills and has not been reviewed against this direction.

Principles that hold across everything:

- Say one thing. One real thing and one line about it. A second idea is a second screen, slide, or section.
- Personal, not corporate. It should read like I wrote it. A builder’s notebook, not a product page.
- Quiet by default. Loud type is a tool for a cover or an announcement, not the house voice.
- Real things only. Real photos, screenshots, numbers, and code. Never invent data to fill a layout.
- Inspiration is not replication. Take the feeling of a reference, never its stats, layouts, or brand marks.
- Rethink before you reskin. A new direction gets a new layout, not new colours on an old one.

## How it should feel

Modern and current — sharp, calm, high-contrast dark UI that reads state-of-the-art without looking trendy or over-designed.
Utilitarian editorial: a builder’s notebook, not a marketing landing page. Confidence comes from clarity and restraint, not glow, gradients, or chrome.

Dense tools stay scannable; long-form stays readable. Nothing cute, nothing skeuomorphic, nothing “AI brochure.” Gradients should mostly be avoided — flat color keeps the system simple.

## Vercel-like craft

Borrow composition discipline from [Vercel’s design.md](https://vercel.com/design.md): precise, calm, direct, evidence-led interfaces where the first viewport carries the argument and hierarchy beats decoration.

Apply that craft on _my_ palette. Web stays flush. iOS uses Apple’s geometry — not Vercel’s light/dark product chrome, and not a clone of their report templates.

## The look

Deep forest-green canvas. Off-white headings, fake-gray body. Surfaces step up in green. Yellow and orange appear rarely and small. Everything else stays quiet.

Web: flat and flush — no shadows, no pills, no decorative cards, no filled buttons. State is carried by yellow text and underlines.

iOS: the same colours on system chrome. No hover. See [iOS](#ios).

## Colors (use these names)

| Name              | Hex       | Role                                                        |
| ----------------- | --------- | ----------------------------------------------------------- |
| `deep-greeny`     | `#0C110B` | Page ground on web and posts. Replaces black                |
| `dark-greeny`     | `#181D16` | Raised surface — banners, panels, code chips, editor bg     |
| `mid-dark-greeny` | `#293126` | Hairlines between sections, second surface step             |
| `greeny`          | `#3E4939` | Quiet edges, selected rows, text on light grounds           |
| `sage`            | `#8A9C81` | Data marks and the pull quote. Not for body text            |
| `fake-gray`       | `#D7E2CC` | Body text and meta                                          |
| `off-off-white`   | `#DDD9C0` | Warm body text for long reading                             |
| `off-white`       | `#ECEBE3` | Headings, bold lead-ins, link text. Daytime ground in posts |
| `yellow`          | `#FFFF11` | Accent 1 — small only                                       |
| `orange`          | `#F09139` | Accent 2 — small only, rarer than yellow                    |
| `white`           | `#FFFFFF` | Hard contrast only                                          |

`white` (pure `#FFFFFF`) should be used sparsely — prefer `off-white` or `off-off-white` for type and surfaces.
Pure black (`#000000`) is not a background. Use `deep-greeny`.

Semantic extras (`red`, `purple`, `green`, `blue`, …) exist for status in apps — not brand accents, and not in posts or on the site.

Accent rules:

- Yellow marks the one thing to look at: the active nav item, the primary link of a pair, a single word or label.
- Orange is for a second, rarer signal, such as an availability marker or a warning. Never next to yellow in the same block.
- Neither is used as a fill or for type larger than a label. A thin outline or underline is fine.

Prefer opacity mixes (`border-greeny/20`, `bg-white/5`) over new hex values.
In Tailwind themes, warmer text tokens may still be named `white` / `gray` in code — keep the human names (`off-white`, `off-off-white`, `fake-gray`) in docs and conversation.
In Figma the variables are named `DeepGreeny`, `DarkGreeny`, `MidDarkGreeny`, `Greeny`, `Sage`, `FakeGrey`, `OffOffWhite`, `OffWhite`, `Yellow`, `Orangey`.

## Shapes

Web and dashboards: corner radius is `0`. Rectangles only. `rounded-full` is reserved for avatars, status dots, and count badges. No rounded buttons or card pills.

Social posts: the frame itself is always square-cornered, because it gets posted that way. A panel or a paper note inside a post may be rounded or slightly tilted.

iOS: do not apply that rule. Use the system continuous radii in [iOS](#ios).

## Type

Three families, one job each:

- Inter — everything by default. Semibold for headings and bold lead-ins, regular for body. Dashboard: Geist Sans in the same roles. iOS: SF Pro.
- Instrument Serif — what is said out loud: a pull quote on the site, a title on a photo or an aside in a post. Never for body text, UI, or headings in tools.
- Geist Mono — handles, paths, addresses, counts, timestamps, real code. In posts also small capital labels.

Rules:

- Letter spacing never goes below −3%.
- Prefer weight and size for hierarchy. Lowercase headings stay.
- Dates read `dec 4th`: month first, the day as you would say it.
- Break lines by hand where it matters. No word or emoji alone on a line.

Site sizes (desktop): greeting 52 px semibold, intro line 34 px regular, section headings 26 to 34 px semibold, body 18 px at 1.65, pull quote 64 px serif. Scale down on small screens; body stays at 16 px or more.

Long-form: comfortable body, generous reading measure.
Dense tools: override down to smaller sizes locally — don’t import blog margins into a control panel.

## Interaction

- Rest: transparent / quiet
- Links: underlined text. In a pair, the primary link is yellow and the secondary is off-white. No boxes, fills, pills, or arrows.
- Hover and focus: a thicker underline or yellow text. Focus must stay visible for keyboard use.
- Selection and active rows: `greeny` background with off-white text, or yellow text alone. No yellow fill.
- Nav: text-first; colour carries state. The active item is yellow text. dashy uses muted → white → yellow text with a sticky blurred bar. iOS uses system nav and tabs. Same family, different density.

## Depth (without elevation)

No box shadows. Hierarchy comes from the green surface steps and opacity — not stacked cards.
Hairline borders (`mid-dark-greeny` / `greeny`) are fine for lists and tool chrome; don’t box every block.

## The site (frytg.digital)

The decided homepage keeps the existing structure and copy and changes only the style.

- Name left, links right. A left-aligned greeting and a large intro line. Two text links under it.
- Sections separated by one hairline. Some have the heading in a left column and a bulleted list on the right; others run full width. Lists start each item with a bold lead-in.
- Content column about 1000 px on desktop.
- The pull quote is the only serif on the page, in `sage`.
- The freelance banner is a `dark-greeny` rectangle with the mono marker in orange.
- Fonts are self-hosted. No third-party requests are added.

## Social posts

- Formats: story 1080 × 1920, post 1080 × 1440, square 1080 × 1080. In a story nothing to read sits in the top 250 px or the bottom 340 px.
- Margin 56 px on every side. Distances come from one scale: 16, 24, 40, 64, 96.
- One ground per post: a photo if there is one, `deep-greeny` if not, `off-white` for a daytime slide.
- One line: a sentence at 48 px, or one to three loud words at 144 px or fit to the width. Nothing smaller than 32 px.
- One extra or none: a real chart, a screenshot, a second photo, or a paper note.
- A screenshot keeps its own look and is cropped, not redrawn. A chart is redrawn only from real data, with square marks in the green scale.
- A shared post shows avatar, name, handle, the words, and a source line such as `posted on mastodon · dec 4th`.
- Lowercase, ending with a plain period.

## Do / don’t

Do: keep the green canvas; keep yellow and orange small; stay flush on the web; use text links; name colors `deep-greeny` / `dark-greeny` / `greeny` / `sage` / `yellow` / `off-white` / `off-off-white` / `fake-gray` in conversation and docs; use pure `white` sparingly.

Don’t: black backgrounds, purple-on-white themes, cream brochure looks, serif body text, pure-white page backgrounds, pill CTAs, filled yellow buttons, drop shadows, decorative gradients, extra accent colors, or generic SaaS card grids when a flat list would do.

Also don’t, because they read as generated design: numbered sections, small labels above every heading, a centred hero with two pills, arrows after links, status dots and badges for decoration, icon tiles, stat widgets copied from another product, or rounded frames on posts.

On iOS, also don’t: radius-0 settings rows, custom tab bars, or `systemBackground` black leaking next to the canvas.

## iOS

Same names, same yellow-for-interaction rule, same refusal of glow and brochure chrome. Different structure. An iOS app should feel like a current Apple app that happens to live on the green canvas — not a port of frytg.digital.

Follow [Apple’s Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/). When this file and HIG disagree on controls, layout, or chrome, HIG wins. This file still owns colour and tone.

### Platform

- SwiftUI. Default chrome is `NavigationStack` plus the system tab bar (`TabView` / `Tab`) on iPhone and iPad. Same binary; compact vs regular is padding and type, not a different shell.
- A sidebar (`NavigationSplitView`) is only for complex, multi-section apps with a persistent source list. Two or three top-level screens stay on tabs. Do not add a sidebar because the device is an iPad.
- Settings-style screens: inset grouped `List`, large title, section headers and footers. Destructive actions use a confirmation dialog and system red.
- Binary preferences are toggles, not a two-segment picker. Use a picker when there are three or more choices.
- SF Symbols for tab and nav icons. Short tab labels.
- Hit targets at least 44pt. Primary controls stay put — reserve space for secondary chrome so it fades in instead of shifting the layout. Docks use `safeAreaInset`.
- VoiceOver labels on controls; don’t hide a disabled primary button. Honour Reduce Motion: no bounce-for-delight.

### Surfaces

`preferredColorScheme(.dark)` and `UIUserInterfaceStyle: Dark`. Never let system dark black (`systemBackground`) show through.

- `dark-greeny` — window, nav, tab bar, grouped-list page
- `mid-dark-greeny` — inset-grouped rows (the iOS secondary-grouped lift)
- `yellow` — tint, selected, pressed, prominent fill. There is no hover on iPhone.
- `greeny` — text on yellow, hairlines
- `orange` — warning / thermal / permission, not a second brand
- `off-white` / `off-off-white` — labels and reading; `fake-gray` at opacity for secondary

Paint the screen (`containerBackground`, list `scrollContentBackground(.hidden)`, row fills). Do not set `UIView.appearance().backgroundColor` or a global `UITableViewCell` background — those square off grouped cells and leak into alerts.

### Shapes (iOS)

Use system continuous corners. Typical radii: **10** grouped list (and sidebar highlight if you have one), **12** buttons and standalone rows, **24** a large primary control. Capsules only for avatars, status dots, and count badges — not for settings rows or CTAs.

- Inset-grouped sections are one card: first row rounds the top, last row the bottom, middle rows are square.
- `listRowBackground` with a plain colour lets the list clip. If you draw the card yourself, use `UnevenRoundedRectangle` from the row index — first / middle / last / only.
- Do not use `ContainerRelativeShape` as a section-wide row background. It stamps the section card onto every row (a stray bottom-right corner on a middle row).
- If a sidebar exists: selection is a 10pt continuous rounded rect, inset (~8pt horizontal), yellow fill + `greeny` text. Unselected rows are clear, not a full-bleed rectangle.
- Nav and tab bars stay system chrome on the canvas: opaque, no shadow, yellow tint, muted unselected tab items. Don’t replace them with a flush custom bar.

### Type

SF Pro (system sans). Mono for counts, paths, timestamps, hardware shortcuts. No Inter, Geist, or serif display — those are site/dashboard. Weight and size for hierarchy; lowercase titles are fine where the product already uses them.

### Controls

- Rest: quiet, transparent or grouped-row fill.
- Pressed: yellow text, or yellow fill + `greeny` text.
- Selected: yellow + `greeny`, or a yellow checkmark on a grouped row.
- Disabled: opacity, still in the tree for VoiceOver.
- Text fields: `.plain` on the canvas; caret is yellow. Don’t ship the default dark rounded field.
- Segmented controls (3+ options): yellow selected segment, `greeny` selected title.
- Prominent onboarding actions: 50pt-min filled button, 12pt continuous, yellow + `greeny`. Back stays a text button.

### Do / don’t (iOS)

Do: native lists and tabs; reserved layout so the primary control never jumps; name the same colours; keep yellow for interaction only.

Don’t: restyle Settings into a web tool; square primary controls against rounded lists; glow or drop shadows on the main action; serif “editorial” titles; extra accents; cards-on-cards.
