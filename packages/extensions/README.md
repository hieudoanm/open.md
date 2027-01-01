# packages/extensions — open.md editor extensions

Editor integrations for [open.md](../../README.md), the Markdown static site
generator. All three editors share the same `@open.md/wasm` build of
`open-md-markdown` plus the `open-md` CLI — see each subdirectory's `AGENTS.md`
for details.

## Layout

- `editors/vscode/` (`@open.md/open-md-vscode`) — VS Code extension: Markdown
  preview (webview + `md.css`), table of contents, `MD###` lint diagnostics,
  word count, selection/line editing toggles, document formatting, and
  `open-md build|graph|serve` commands.
- `editors/zed/` (`open-md-zed`) — Zed extension: slash commands embedding
  `open-md-markdown` rendering/linting.
- `editors/jetbrains/` (`open-md-jetbrains`) — IntelliJ Platform plugin (Kotlin)
  shelling out to the `open-md` CLI for preview/TOC/lint.

## Commands

Run inside each editor directory:

```bash
pnpm install && pnpm build && pnpm typecheck && pnpm lint   # vscode
cargo build --target wasm32-wasip2                          # zed (see its AGENTS.md)
./gradlew build                                             # jetbrains
```

VS Code packaging: `pnpm package` → `build/extension-vscode-open-md.vsix`
(requires `mkdir -p build` and `--no-dependencies`; see its `AGENTS.md`).

## Conventions

- Wasm init uses `initSync` — never async `init()` (fails in the CJS bundle).
- Lint rules live in `open-md-markdown::lint`; extensions only map `MD###` ids
  to editor diagnostics — do not reimplement rules.
- `md.css` comes from `crates/open-md-theme` at build time; never fork it.
