---
name: design-mode
description: >-
  Design or restyle UI with an agent without the default AI look: replace vague style words with decisions, enforce a
  ban list for layout, color, and copy, use semantic tokens instead of hex codes, start from a reference instead of a
  blank page, set type, motion, and gesture behavior with real numbers, respect reduced-motion and contrast settings,
  screenshot the result, and finish with a cutting pass. Use when the user asks to "design a page", "build a
  component", "make this look better", "restyle this", "unslop the UI", "this looks AI-generated", "make this feel
  smoother", "add a drawer/sheet/swipe", "design mode", or starts any frontend or visual UI work.
license: MIT
metadata:
  author: frytg
  created-by-agent: claude-code
  category: engineering
  inspirations: >-
    emilkowalski/skills apple-design (Apple WWDC fluid interface and typography talks, translated for the web)
  updated: '2026-12-19'
---

# Design mode

Style adjectives give an agent nothing to act on. It resolves "modern" or "polished" to the most common pattern it
knows, and the result looks like every other generated page. The output of this mode is a quiet screen where every
visual and motion choice traces back to a written rule: a ban, a token, a number, or a reference.

## Workflow

1. **Load the rules.** Before touching UI, look for a design file in the repo: `DESIGN.md`, `DESIGN_RULES.md`, or a
   design section in `AGENTS.md`. If none exists, use the defaults below and offer to create `DESIGN.md`. Every rule is
   a ban or a number, never an adjective.
2. **Start from a reference.** Use an existing component, the project's best screen, or a screenshot the user names.
   If there is none, ask for one before building from zero.
3. **Use tokens only.** No raw hex values. Use `background`, `surface`, `foreground`, `text-secondary`, `border`,
   `accent`. Surfaces stay neutral, and `text-secondary` keeps at least 4.5:1 contrast. The accent appears only on
   active or selected state.
4. **Build, then look.** Run the dev server so fonts and assets load. Screenshot light, dark, desktop below the fold,
   and 390×844 phone (headless Playwright or `agent-browser`). Check each against the rules. Fix clipped text,
   horizontal overflow, broken dark mode, and banned patterns before saying done. For anything that moves, slow the
   animation down and grab it mid-flight, because jumps and seams hide at full speed.
5. **Cut.** Remove the subtitle that repeats the heading, the unasked badge, the second shadow, the icon next to every
   label. Keep one good interaction, not five effects. Fewer elements is not the goal by itself: keep a detail when
   it spares the user a click, such as the file size next to a download link.

## Default bans

- Title case or all caps. Use sentence case. No eyebrow labels above headings.
- Weights other than regular, medium, and bold.
- Icons in rounded or glowing boxes. Letter-in-a-square fake logos.
- Gradients, glow, nested cards. Shadows only on elements that float.
- A translucent surface on top of another translucent surface, because the text on it stops being legible.
- The palettes models fall back on, such as warm sand with a rust accent or near-black with violet glow. Pick colors
  from the subject itself unless the brief names a palette.
- Tags and chips that only decorate a heading, image, or card. Pill and outlined shapes signal something clickable.
- Status signals with nothing behind them: a pulsing dot on static data, a "scroll down" hint, text turned sideways
  along the page edge.
- A row of buttons to pick a mode, size, or filter. Use a segmented control, tabs, or a select. One primary action per
  section.
- Colored left bar on selected rows. Green check-in-circle on every status. `01 02 03` prefixes unless the steps are a
  real sequence.
- Avatar stacks that fan out on hover.
- Sparkle emoji in headlines.
- Guessed external image URLs. Use generated, user-supplied, or inline SVG assets stored in the project.
- Catch-all navigation labels when a precise one exists: "Invoices" beats "Dashboard", "Team" beats "General".
- Confirm dialogs for actions that undo can reverse. Keep confirmation for destructive, permanent actions.

Add a ban every time a pattern annoys the user once, with the reason next to it.

## Opening screen

- If people come to the page to work or read, the first screen shows the work or the text. An admin panel, a reference
  page, or an article list gets no banner in front of it.
- A hero is for pages that sell or announce something. Give the headline the whole width instead of half a column next
  to a picture. Under it go one or two short sentences (25 words at most) and a single call to action. Leave out the
  row of key figures that models like to add below.
- On desktop the top bar stays on one row, and the product name outweighs the menu items.

## Copy

- Plain statements of what the thing does for the reader. Drop marketing filler ("effortless", "next-level",
  "supercharge") and runs of adjectives in front of a noun.
- A heading names the gain, the number goes in the body: "Lasts a full workday", not "4,800 mAh battery".
- One headline, one style. Don't break it halfway and set the rest in italics.
- Generated copy uses commas, colons, or a new sentence instead of em or en dashes. Text the user wrote stays as is.

## Type numbers

- Use `system-ui` unless the project names a typeface. At most two families. Numbers in tables and timers get
  `font-variant-numeric: tabular-nums`, not a monospace font.
- At most three text sizes below the hero: heading, body, small. When something needs to stand out, change its weight or
  color before adding a size between two steps. Dense data tables may use a fourth size. The hero headline and the
  product name sit outside this limit.
- No text under 13px (`0.8125rem`). Body paragraphs and lists share one size. Body text runs at most `65ch` wide.
- Letter spacing depends on size. Display text gets `-0.02em` to `-0.05em`, body text stays at `0`. One value for
  every size is wrong somewhere.
- Line height goes down as size goes up: about `1.0` to `1.2` for display, `1.5` for body.
- Spacing in `rem`, so the layout grows with the user's text size setting instead of clipping.

## Motion and gestures

Load [references/motion.md](references/motion.md) before adding or changing a transition, animation, drag, swipe,
sheet, or carousel. It sets durations, easing, springs, gesture physics, and the reduced-motion fallback.

## Accessibility settings

- `prefers-reduced-transparency: reduce`: make translucent surfaces solid and drop the blur.
- `prefers-contrast: more`: solid backgrounds with a visible border.

## Done when

- [ ] No raw hex, no off-scale font size, weight, or letter spacing.
- [ ] No banned pattern in the screenshots or the copy.
- [ ] Light, dark, desktop below the fold, and phone width checked, with no horizontal overflow.
- [ ] Moving parts can be interrupted mid-flight without a jump.
- [ ] With `prefers-reduced-motion: reduce` on, every moving part swaps to the fade from
      [references/motion.md](references/motion.md).
- [ ] Cutting pass done; say what was removed.
