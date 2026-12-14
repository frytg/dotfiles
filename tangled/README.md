# tangled

Custom Deep Sage stylesheet for [tangled.org](https://tangled.org), following [`docs/DESIGN.md`](../docs/DESIGN.md).

## Files

- [`deep-sage.css`](./deep-sage.css) — overrides Tangled's built-in dark theme custom properties (`--color-background-*`, `--color-foreground-*`, `--color-border-*`, `--color-syntax-*`, `--color-ansi-*`, `--radius-*`, and fonts) with Deep Sage surfaces, Precision Chamfer corners (`4px` / `6px` / `8px`), and Whisper Alpha Hairlines.

## Usage

- **Stylus / UserStyle:** create a style matching `domain("tangled.org")` and paste `deep-sage.css`.
- **Browser custom CSS injector:** scope `deep-sage.css` to `tangled.org` with Tangled set to dark mode (or system dark).
