# AGENTS.md — packages/extensions/editors/vscode

VS Code extension: **open-md** — Markdown preview, table of contents, linting,
word count, editing toggles and site commands, all powered by the
`@open.md/wasm` build of `open-md-markdown` plus the `open-md` CLI.

Replaces the typical Markdown-extension stack (docs-markdown,
markdown-all-in-one, markdownlint, wordcount) with one open-md-branded
extension.

## Layout

- `src/wasm.ts` — `initSync` + typed wrappers over `@open.md/wasm` (`render`,
  `lint`); the only file that knows the JSON shapes
- `src/preview.ts` — webview preview (open-md `md.css`, debounced live refresh,
  anchor + relative `.md` link clicks)
- `src/toc.ts` — `openmd.insertToc`: nested TOC from the rendered outline,
  inserted after frontmatter inside `<!-- open-md:toc -->` open-md
- `src/edit.ts` — selection/line toggles (bold, italic, strikethrough, inline
  code, heading cycle, bullet/ordered/task lists)
- `src/format.ts` — `DocumentFormattingEditProvider` + `onWillSaveTextDocument`
  auto-format, gated by `openmd.formatOnSave` (both via `format_markdown`)
- `src/lint.ts` — `open-md-wasm` lint → `DiagnosticCollection` (`MD###` codes),
  gated by `openmd.lint.enabled`
- `src/words.ts` — status-bar word count (code spans/blocks excluded)
- `src/cli.ts` — `open-md build|graph|serve` via `child_process`, cwd =
  workspace root, dirs from `openmd.contentDir`/`openmd.outputDir`
- `src/extension.ts` — activation wiring only
- `scripts/build.mjs` — esbuild CJS bundle; `vscode` stays external,
  `@open.md/wasm` is bundled, `open_md_wasm_bg.wasm` + `md.css` copied to
  `dist/`
- `dist/` — build output (gitignored); `main` points here

## Commands

```bash
pnpm build:wasm   # first time: builds crates/open-md-wasm (wasm-pack path)
pnpm build        # esbuild bundle → dist/extension.js + wasm + md.css
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint
pnpm package      # → build/extension-vscode-open-md.vsix
```

## Conventions

- Wasm init uses `initSync(bytes)` — never the default `init()`, which would try
  `fetch(new URL('open_md_wasm_bg.wasm', import.meta.url))` and fail in the CJS
  bundle.
- `package.json` `name` must be unscoped (`@open.md/open-md-vscode`) — vsce
  rejects `@scope/*`.
- `vsce package` needs `--no-dependencies` (workspace `@open.md/wasm` is
  bundled) and the `--out` dir must exist first (`mkdir -p build`).
- `@types/vscode` must not exceed `engines.vscode` or vsce fails.
- `render_markdown`/`lint_markdown` return JSON **strings** — parse once in
  `wasm.ts`, nowhere else.
- The preview's dark mode is the `md-dark` class on `.md` (see
  `crates/open-md-theme`); `md.css` is copied from
  `crates/open-md-theme/assets/md.css` at build time — never fork it.
- Lint rules live in `open-md-markdown::lint` — don't reimplement rules in
  TypeScript; map `MD###` ids to diagnostics here only.

## Validation

`pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm package`.
