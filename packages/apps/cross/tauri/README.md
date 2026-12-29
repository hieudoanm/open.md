# open-md Notes

A Tauri desktop Markdown vault inspired by Obsidian, focused on two core
features: wiki-style note links and an interactive graph. Notes are ordinary
`.md` files — no cloud service or account.

## Features

- Markdown editor with live preview (CodeMirror + `marked`)
- Wiki links such as `[[System Design]]` and aliases such as
  `[[System Design|design notes]]`
- Clicking an unresolved link creates the note
- Outgoing-link and backlink side panel
- Interactive D3 force graph with drag, zoom, pan, labels, and unresolved nodes
- File-backed vault in development; browser preview falls back to localStorage

## Layout

- `src/app/` — Next.js 16 static export (the whole UI is `/`)
- `src/components/editors/md/` — vault UI components
- `src/hooks/editors/md/` — CodeMirror, rendering, and scroll-sync hooks
- `src/lib/editors/md/` — note types, Markdown rendering, storage adapter, and
  wikilink/graph logic
- `src/data/editors/md/seed.ts` — browser-preview seed vault imported from
  `notes/*.md`
- `src/types/` — TypeScript module declarations, including raw `.md` imports
- `notes/` — Markdown vault used by the desktop backend in development
- `src-tauri/` — standalone Tauri 2 crate exposing `load_vault`,
  `save_vault_note`, and `delete_vault_note`
- `public/` — favicon, app icon, logo, manifest, and social-image assets
- `e2e/screenshots.mjs` — Playwright capture script for deterministic app-state
  screenshots
- `screenshots/` — generated PNG captures of the vault, editor modes, and graph

## Commands

```bash
pnpm install
pnpm run dev       # Next.js dev server on :3000
pnpm run build     # static export → out/
pnpm run lint
pnpm run typecheck
pnpm run test           # Vitest suite
pnpm run test:coverage  # 80% line/branch/function/statement thresholds
pnpm run format         # Prettier write
pnpm run e2e:screenshots  # regenerate screenshots/ (run build first)
pnpm run desktop   # tauri dev (needs Rust)
pnpm run tauri build   # production bundles
```

## Vault storage

In debug builds the vault is `./notes` beside this package, so edits update the
Markdown files in this repository. Set `OPEN_MD_VAULT_DIR` to use another
folder. In release builds the vault lives in the platform application-data
directory (`<data-dir>/open-md/notes`) and is seeded from the bundled notes on
first launch.

## Conventions

- Keep `output: "export"` — Tauri serves `out/`; no server features.
- No `basePath`/`assetPrefix` — the app is not deployed to GitHub Pages.
- Tailwind CSS v4 + DaisyUI (`open-md` theme) only; Inter via `next/font`.
- Rust deps exact-pinned (`=`); the src-tauri crate is intentionally outside the
  root workspace so `cargo build --workspace` stays CLI-only.
