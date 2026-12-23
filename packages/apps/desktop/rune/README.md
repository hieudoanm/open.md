# open-md Notes (Rune)

A native desktop Markdown editor with live preview, built with
[Rune](https://github.com/anomalyco/rune) + rune-kit — no webview. Sibling of
the Tauri app in [`../tauri`](../tauri/README.md).

## Features

- Vault sidebar: every `.md` note in the vault, full-text filter, hover
  close button to delete (with confirmation), double-click to rename
- `CodeEditor` pane: Markdown source with syntax highlighting, line numbers,
  soft-wrap, auto-indent, multi-caret, undo, and a context menu
- Live preview pane: full `Markdown` rendering (headings, lists, tasks, code
  fences with highlighting, tables, quotes, links) — selectable/copyable
- Obsidian-style `[[wiki links]]`: `[[Note]]` / `[[Note|alias]]` render as
  clickable links; unresolved targets create the note on click. Backlinks
  are listed per note in the sidebar
- Collapsible vault sidebar (‹/› toggle in the top bar)
- Link graph pane (Preview/Graph switch): notes as nodes sized by degree,
  `[[wikilinks]]` as edges — drag nodes to pin, drag space to pan, scroll to
  zoom, click a node to open it, "Re-layout" re-settles the forces
- Debounced autosave (~800 ms) to `<id>.md` files; status line shows
  word/character/line counts and transient notices
- Linear-inspired dark/light theme following the system appearance

## Vault

Notes are plain `.md` files in a vault directory, resolved in this order:

1. `OPEN_MD_VAULT_DIR` environment variable
2. `../tauri/notes` in debug builds (the dev vault shared with the Tauri app)
3. `<data-dir>/open-md/notes` in release builds (seeded with `welcome.md`)

See `src/vault.rs` for the port of the Tauri app's storage layout.

## Commands

```bash
cargo run                    # run the app
cargo test                   # unit/integration tests
cargo clippy --all-targets -- -D warnings
cargo fmt -- --check
```

## Layout

- `src/main.rs` — app entry (`AppSpec`)
- `src/lib.rs` — library surface for tests
- `src/doc.rs` — seed document + document statistics
- `src/vault.rs` — vault dir resolution, note load/save/delete/rename
- `src/wiki.rs` — `[[wikilink]]` parsing, preview transform, backlinks
- `src/graph.rs` — link-graph topology + force-directed layout (pure, no rune)
- `src/state.rs` — vault state, editor document, debounced save, graph
  gestures (pan/zoom/drag/click), derived data
- `src/theme.rs` — Linear palette through rune-kit
- `src/view.rs` — sidebar, editor/preview panes, delete dialog, chrome
- `tests/` — integration tests (`doc`, `vault`, `wiki`)

The crate is standalone (excluded from the root Cargo workspace) and pins
Rune/rune-kit by git revision — see `AGENTS.md`.
