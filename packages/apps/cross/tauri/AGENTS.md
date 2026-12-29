# AGENTS.md — open-md Notes desktop app

Tauri 2 desktop Markdown vault with a Next.js static-export frontend. Keep the
frontend, vault seed notes, tests, screenshots, and `src-tauri/` shell together
in this directory.

## Structure

- `src/app/` — root layout/page, global styles, loading UI, 404 UI, and route
  error boundaries. The whole application currently lives at `/`.
- `src/components/editors/md/` — vault UI components and component tests.
- `src/hooks/editors/md/` — CodeMirror, Markdown rendering, and scroll-sync
  hooks.
- `src/lib/editors/md/` — note types, Markdown rendering, storage adapters,
  slugs, dates, and wikilink/graph logic.
- `src/data/editors/md/seed.ts` — browser-preview seed vault imported from
  `notes/*.md`.
- `src/types/` — TypeScript module declarations, including raw `.md` imports.
- `notes/` — development vault used by the desktop backend; treat contents as
  user Markdown, not generated code.
- `public/` — favicon, icon, logo, manifest, and social-image assets.
- `e2e/screenshots.mjs` — local static-file server plus Playwright capture
  script.
- `screenshots/` — generated reference PNGs for the vault, editor modes, and
  graph.
- `src-tauri/` — standalone Tauri 2 crate exposing `load_vault`,
  `save_vault_note`, and `delete_vault_note`.

## Commands

```bash
pnpm install
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage    # enforces 80% lines/branches/functions/statements
pnpm build            # static export → out/
pnpm e2e:screenshots  # regenerate screenshots/; requires a fresh build
pnpm desktop          # tauri dev
```

Rust shell checks from `src-tauri/`:

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Conventions

- Keep `output: "export"` in `next.config.ts`; Tauri serves `out/` and no
  server-side Next.js features are available.
- Do not add dynamic routes, server actions, runtime fetches, or Node-only
  endpoints to the frontend.
- Vault Markdown in `notes/` is user content: do not format it with Prettier.
- Tailwind CSS v4 + DaisyUI (`open-md` theme) only; Inter via `next/font` in the
  root layout. `global-error.tsx` must own its document and styles because it
  bypasses the root layout.
- Vitest uses jsdom globals from `vitest.config.mts` and shared browser API
  mocks from `vitest.setup.ts`.
- Keep coverage at or above the configured 80% global thresholds; prefer
  behavior-focused tests over mocking implementation details.
- Screenshot captures are deterministic Chromium renders of the static export;
  review the PNGs visually after changing layout, theme, graph behavior, or
  seeded notes.
- Rust dependencies in `src-tauri/` stay exact-pinned. The crate is
  intentionally outside the root Cargo workspace.
- Do not commit `coverage/`, `test-results/`, `next-env.d.ts`, or
  `*.tsbuildinfo`.
