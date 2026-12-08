# opencode-svg-block

Renders ```` ```svg ```` fenced code blocks as actual SVG in OpenCode Desktop sessions, in place of the highlighted
source: assistant replies, tool output, and Markdown previews.

It is a GUI part (`./gui-experimental`) plus an empty server part, so the plugin has a stable id and loads like any other
plugin package.

![An SVG block rendered inline in an OpenCode Desktop session](docs/screenshot.png)

## Requirements

- OpenCode Desktop 2.4.x. The GUI plugin API is experimental and Desktop-only; the TUI still shows the code.
- The prebuilt `dist/gui-experimental.cjs` is committed, so installing from Git needs no build step.

## Install

The repository is private, so install it from a machine that has GitHub access (the Git credentials you already use are
enough):

```sh
opencode plugin add github:343max/opencode-svg-block
```

That installs the package into the global plugin store and adds it to `~/.config/opencode/opencode.json(c)`, which is
what the Desktop app reads GUI parts from.

Follow the `main` branch to pick up new versions automatically:

```sh
opencode plugin add github:343max/opencode-svg-block#main
```

A bare repository spec stays at the installed version; update it yourself with `opencode plugin update
opencode-svg-block`. Remove it with `opencode plugin remove opencode-svg-block`.

For local development, point at the working copy instead:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["file:///Users/max/Projects/opencode-svg-block"]
}
```

A plain absolute path works too. The config watcher reloads the plugin on save; no restart is needed for server
changes, and a rebuilt GUI bundle reloads in every window.

## Use

Ask for a drawing, or write one yourself:

````markdown
Here is the pipeline:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 80">
  <title>Pipeline</title>
  <rect x="4" y="20" width="90" height="40" rx="8" fill="none" stroke="currentColor" />
  <rect x="146" y="20" width="90" height="40" rx="8" fill="none" stroke="currentColor" />
  <path d="M94 40H146" stroke="currentColor" stroke-width="2" />
  <text x="49" y="45" text-anchor="middle" fill="currentColor" font-size="12">build</text>
  <text x="191" y="45" text-anchor="middle" fill="currentColor" font-size="12">ship</text>
</svg>
```
````

To make models reach for it, add a line to `AGENTS.md`:

```markdown
When showing a diagram, draw it as a ```svg fenced block with a complete `<svg>` root and a `viewBox`. Use
`currentColor` for strokes and text so it follows the light or dark theme.
```

### Fence names

| Fence | Language the host reports | Rendered |
| --- | --- | --- |
| ```` ```svg ```` | `svg` | yes |
| ```` ```rendered-svg ```` | `rendered-svg` | yes |
| ```` ```rendered:svg ```` | `renderedsvg` | yes |

The host keeps only letters, digits and `_ # + . -` from the fence's first word, so the colon in `rendered:svg` is
dropped; that spelling is accepted anyway.

### Options

```jsonc
{
  "plugins": [
    {
      "package": "file:///Users/max/Projects/opencode-svg-block",
      "options": { "languages": ["svg"] },
    },
  ],
}
```

`languages` replaces the three default fence names. Use it to stop rendering plain `svg` blocks and only accept the
explicit marker.

A `Save SVG` button appears beside Copy on hover; it writes the sanitized drawing (or the raw source, if it cannot be
sanitized) through the app's save dialog, named after the `<title>`.

## What it does with the markup

1. **Parses** the source as `image/svg+xml`. Anything without a single `<svg>` root, or with an XML parse error, falls
   back to the highlighted code.
2. **Sanitizes** with DOMPurify's SVG + filter profiles. Scripts, `foreignObject`, embedded documents, event handler
   attributes, `javascript:` URLs, and remote `href`/`src` values are removed. `<use>` and SMIL are re-allowed after
   sanitizing, then checked again: references may only point inside the block, and animations may not target `href`,
   `src` or an `on*` attribute.
3. **Namespaces ids** with a prefix derived from the block's content, so two drawings can both use `id="paint"` and
   `url(#paint)` without sharing a gradient. `<style>` selectors are rewritten as well.
4. **Scrubs CSS** in `<style>` and `style=""`: `@import`, `expression(...)`, `javascript:` and `url(...)` targets other
   than `#fragment` references are dropped. `currentColor` is kept, so line art follows the theme.
5. **Renders** the result inline in a `.svg-block` wrapper (`max-width: 100%`, `max-height: 70vh`).

The block only renders once its closing fence arrives, so a streaming or truncated message keeps showing the source
instead of half-drawn markup.

## Limitations

- Desktop only. In the TUI you still get the highlighted source (OpenTUI has no SVG renderer).
- The GUI plugin API is experimental and may change between OpenCode releases; reinstall/adjust against the matching
  `@opencode/plugin` version.
- Animations run; hover/focus interactions inside the drawing do not (no scripts, by design).
- Very large drawings are scaled to the column width and capped at 70vh, not virtualized.
- Links inside the drawing are stripped, so a diagram cannot navigate the app window.

## Development

```sh
npm install
npm run bundle      # writes dist/gui-experimental.cjs
npm test            # vitest + jsdom, sanitizer behaviour
npm run typecheck   # tsc --noEmit
```

The build script is named `bundle` rather than `build` on purpose: OpenCode 2.4.6 tries to run a Git package's
`build` script during `opencode plugin add`, and its embedded npm then fails. Any other script name installs fine.

Run `npm run bundle` before committing source changes: `dist/gui-experimental.cjs` is what the app loads, and it is
checked in.

Visual harness for the sanitizer and styles, in a real browser:

```sh
npx vite build --config preview/vite.config.ts
npx vite preview --config preview/vite.config.ts
```

Then open the printed URL; the page lists its own pass/fail checks above the rendered samples.

Layout:

```
src/index.ts       server part (owns the plugin id)
src/gui.tsx        CodeBlock renderer, Save button, styles
src/sanitize.ts    parse, DOMPurify, id namespacing, hardening
src/svg.css        block layout
test/              sanitizer tests
preview/           standalone browser harness
examples/demo.md   copy-pasteable SVG blocks
dist/gui-experimental.cjs   prebuilt GUI bundle (committed)
docs/screenshot.png
```

## License

MIT
