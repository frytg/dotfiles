# Motion and gestures

Numbers for anything that moves in a `design-mode` screen: transitions, springs, drags, swipes, sheets, and carousels.
The screenshot and cutting rules in `SKILL.md` still apply.

## Motion numbers

- Interface transitions take 140ms to 240ms with an ease-out curve such as easeOutQuint. Exits
  are faster than entries. Never `ease-in`, never `transition: all`. Animate only `transform`, `opacity`, and
  `clip-path`.
- Press feedback starts on pointer-down, not on click: scale to `0.97` over 100ms ease-out.
- No staggered entrance animations, no idle bobbing loops. Content is visible at rest, never left at `opacity: 0`
  waiting for a script.
- Anything the user can touch or interrupt uses a spring, not a CSS transition or keyframes. Default to no bounce
  (Motion: `bounce: 0`, `duration: 0.3` to `0.4`). Allow `bounce: 0.2` only when a flick or throw came before it.
- Enter and exit along the same path. A sheet that rises from the bottom drops back down.
- Popovers and menus grow from their trigger: set `transform-origin` to the trigger, not the center.
- Keyboard highlight moves instantly. Only the mouse gets a glide.

## Gestures

Only for drags, swipes, sheets, and carousels. The element should behave like an object in the hand: it follows the
pointer without lag, carries its speed after release, and the user can catch it again before it settles.

- Track 1:1 with `setPointerCapture` and keep the offset where the user grabbed. Never snap the element to the pointer.
- Wait for about 10px of movement before committing to a direction.
- Never block input during a transition. On interrupt, read the live transform and start the new spring from there.
- On release, pass the pointer velocity into the spring. Pick the snap point nearest the projected end
  (`current + (v / 1000) * d / (1 - d)` with `d = 0.998`), not nearest the release point.
- At an edge, resist more the further the user pulls instead of stopping hard.
- Prefer a proven library (Vaul, Embla, Motion) over hand-written physics.

## Reduced motion

- `prefers-reduced-motion: reduce`: replace slides and springs with an opacity cross-fade of 200ms or less.
- Check it with the setting on before saying done. Every moving part needs the fallback, gestures included.
