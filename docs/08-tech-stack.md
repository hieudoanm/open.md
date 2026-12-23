# 08 — Tech Stack

| Layer     | Technology                                             |
| --------- | ------------------------------------------------------ |
| Core      | Rust (Cargo workspace `crates/*`)                      |
| CLI       | `open-md-cli` — clap, thin                             |
| Markdown  | `open-md-markdown` — one-pass MD→HTML                  |
| Site      | `open-md-site` — zero-dep foundation                   |
| Theme     | `open-md-theme` — `include_str!` assets                |
| Graph     | `open-md-graph` — canvas viewer, no deps               |
| Ingestion | `open-md-wiki` (Wikipedia), `open-md-grobid` (PDF/TEI) |
| MCP       | `open-md-mcp` — stdio JSON-RPC                         |
| Landing   | Next.js static export → GitHub Pages                   |
| Desktop   | `packages/apps/desktop/tauri` notes app                |
| Styles    | `packages/libs/md.scss` → `md.css`                     |
| CI        | GitHub Actions: cargo checks, release, Pages           |
