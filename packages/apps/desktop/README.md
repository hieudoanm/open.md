# Desktop apps

Desktop applications for open-md, grouped by implementation. Each leaf
directory is a self-contained app with its own `AGENTS.md`/`README.md` and is
independent of the CLI Rust workspace.

## Layout

| Path     | App           | Stack                                                                            |
| -------- | ------------- | -------------------------------------------------------------------------------- |
| `tauri/` | open-md Notes | Tauri 2 + Next.js 16 static export (wiki links + D3 graph over a Markdown vault) |

## `tauri/` — open-md Notes

An Obsidian-inspired Markdown notes app: `.md` files on disk, wiki-style
`[[links]]` with aliases, an outgoing/backlinks panel, and an interactive
D3 force graph. See `tauri/README.md` for features, layout, and commands.

Key facts:

- Frontend: `tauri/` is a pnpm package (`open-md-desktop`) producing a static
  export in `out/` — keep `output: "export"`, no `basePath`/`assetPrefix`.
- Backend: `tauri/src-tauri/` is a standalone Cargo crate (`open-md-desktop`)
  exposing `load_vault`, `save_vault_note`, and `delete_vault_note` over the
  filesystem — it is intentionally outside the root Cargo workspace.
- Vault storage: debug builds use `./notes` (or `OPEN_MD_VAULT_DIR`);
  release builds use the platform application-data directory.
- Product name in `tauri.conf.json` is `open-md Notes` (`io.github.hieudoanm.open-md`).

## Conventions

- Tauri apps keep the web frontend and `src-tauri/` in the same directory.
- Rust dependencies are exact-pinned (`=`); pnpm deps are pinned too.
- No Devin attribution in commits; Conventional Commits via commitlint.
