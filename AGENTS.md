# AGENTS.md — open-md

`open-md` is a static site generator for documentation, inspired by docsify —
point it at a folder of Markdown and it produces a complete static site: clean
URLs, file-tree navigation, light/dark themes, and a generated graph page.
Single Rust binary, no Node.js or runtime dependencies.

## Structure

- `crates/open-md-cli` — thin `open-md` binary (clap)
- `crates/open-md-build` — build pipeline (`build(content_dir, output_dir)`)
- `crates/open-md-markdown` — one-pass Markdown → HTML + outline + edges
- `crates/open-md-site` — zero-dep foundation: frontmatter, URL mapping, link
  resolver, HTML escaping
- `crates/open-md-theme` — self-contained theme assets (`include_str!`)
- `crates/open-md-graph` — page-link graph + dependency-free canvas viewer
- `crates/open-md-wiki` — Wikipedia → Markdown converter (`WikiClient`,
  resumable pipeline)
- `crates/open-md-grobid` — academic PDF corpus → TEI/Markdown pipeline
- `crates/open-md-mcp` — MCP server exposing `open_md_*` tools
- `crates/open-md-landing` — OG image / landing asset generation (Rust)
- `crates/open-md-wasm` — `#[wasm_bindgen]` exports over `open-md-markdown`
  (render + lint) for the editor extensions; pnpm package `@open.md/wasm`
- `packages/extensions/editors/{vscode,zed,jetbrains}` — editor extensions: VS
  Code (`@open.md/open-md-vscode`, preview/TOC/lint/word-count/editing + CLI
  commands via `@open.md/wasm`), Zed (`open-md-zed`, slash commands embedding
  `open-md-markdown`), JetBrains (`open-md-jetbrains`, Kotlin plugin shelling
  out to the `open-md` CLI)
- `packages/landing` — Next.js marketing/docs site → GitHub Pages
- `packages/apps/cross/tauri` — Tauri Markdown notes app (wiki links + D3 graph)
- `packages/apps/cross/rune` — native Rune Markdown editor with live preview
  (standalone crate, excluded from the workspace, own `Cargo.lock`)
- `packages/libs/md.scss` — `md.css` stylesheet source (standalone pnpm project;
  compiled copy embedded in `open-md-theme`)
- `packages/landing/docs/` — per-topic docs (architecture, markdown, mcp, graph,
  theming, wiki)

## Commands

```bash
cargo build --workspace
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo fmt --all -- --check
cargo run -p open-md-cli -- build ./docs          # build a site
cargo run -p open-md-cli -- graph docs            # graph.html/.json/.dot
cargo run -p open-md-cli -- --help
```

## Conventions

- Crates stay lean; `open-md-cli` is a thin clap layer — business logic lives in
  the library crates.
- Deterministic, offline builds; no network in the site pipeline.
- URL mapping (`url_for_source`, trailing-slash URLs) is load-bearing — it is
  the public URL contract for serve/resolver/graph.
- Per-crate rules live in each `crates/*/AGENTS.md`; docs in
  `packages/landing/docs/`.

## Validation

`cargo test --workspace` + clippy `-D warnings` + fmt clean; per-crate checks in
each crate's `AGENTS.md`.
