# crates/ — open.md Rust workspace

The Rust workspace behind the open-md static-site generator — markdown pipeline,
site foundation, theme, graph and wiki crates consumed by the CLI, MCP server
and editor extensions.

Members of the root Cargo workspace. Clients (CLI, desktop, extensions, landing)
never reimplement shared logic — they consume these crates.

| Crate                                   | Kind                   | Purpose                                                                             |
| --------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------- |
| [`open-md-build`](open-md-build/)       | library                | Static site build pipeline for open-md                                              |
| [`open-md-cli`](open-md-cli/)           | binary (`open-md`)     | Command-line interface for open-md: build, init, graph, serve                       |
| [`open-md-graph`](open-md-graph/)       | library                | Page-link graph extraction and rendering for open-md                                |
| [`open-md-grobid`](open-md-grobid/)     | library                | PDF → Markdown via GROBID TEI XML: corpus index, search, stats, citation graph, MCP |
| [`open-md-landing`](open-md-landing/)   | library                | open-md landing — YAML → single-file landing page generator (ported from landify)   |
| [`open-md-markdown`](open-md-markdown/) | library                | Markdown rendering for open-md: HTML, outlines, alerts, link rewriting              |
| [`open-md-mcp`](open-md-mcp/)           | binary (`open-md-mcp`) | MCP server exposing open-md as tools over stdio                                     |
| [`open-md-site`](open-md-site/)         | library                | Content discovery, navigation and link resolution for open-md                       |
| [`open-md-theme`](open-md-theme/)       | library                | Embedded theme assets and page templates for open-md                                |
| [`open-md-wasm`](open-md-wasm/)         | library                | WebAssembly bindings for open-md-markdown (editor extensions)                       |
| [`open-md-wiki`](open-md-wiki/)         | library                | Wikipedia article → clean Markdown converter                                        |

## Layering

```
open-md-cli ──▶ open-md-grobid
```

`open-md-grobid` owns the shared logic; consumers stay thin shells over it.

## Commands

```bash
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo fmt --all -- --check
cargo run -p open-md-cli    # run the CLI
```

The Rune desktop app under `packages/apps/desktop/rune` is deliberately
**excluded** from this workspace — it pins the Rune framework by git revision
and carries its own lockfile.
