# packages/apps/desktop/rune — open-md Notes (Rune app)

Obsidian-style Markdown notes app — vault sidebar, `[[wikilinks]]`, backlinks,
editor + live preview — built with Rune + rune-kit. Native-Rust sibling of
the Tauri app in `../tauri`; both share the same on-disk vault format
(`<id>.md` files). See the repo-root `AGENTS.md` for workspace conventions.

## Commands

```sh
cargo run                    # the app (binary: open-md-notes; generic dock icon)
cargo test                   # tests/{doc,vault,wiki,graph}.rs
cargo clippy --all-targets -- -D warnings
cargo fmt -- --check
./scripts/package-app.sh     # release build → target/dist/open-md Notes (Rune).app
./scripts/install-local.sh   # package + install to /Applications + launch
```

## Structure

- `src/main.rs` — `AppSpec` entry only (title, 1200×760, min 860×480, `poll`
  drives the debounced save + notice expiry).
- `src/lib.rs` — exposes `doc`, `state`, `theme`, `vault`, `view`, `wiki`
  for `tests/`.
- `src/doc.rs` — seed Markdown (`SEED`) and pure `stats()` (words/chars/lines).
- `src/vault.rs` — vault dir resolution (`OPEN_MD_VAULT_DIR` → debug
  `../tauri/notes` → `<data-dir>/open-md/notes`), `Note` model,
  load/save/delete/rename. Port of `../tauri/src-tauri/src/lib.rs`.
- `src/wiki.rs` — pure wikilink port of `../tauri/src/lib/editors/md/wikilinks.ts`:
  `title_to_id`, `extract_targets`, `to_markdown` (`[[x]]` →
  `[x](open-md-note:x)`), `target_from_href`, `find_by_target`, `unique_id`,
  `backlinks`. Code spans/fences stay untouched.
- `src/graph.rs` — pure link graph: nodes = notes, edges = resolved
  `[[wikilinks]]` (unordered-deduped), Fruchterman–Reingold-style settle,
  `recentre`, `node_at`/`node_at_if` hit-tests, `local_mask` (current note +
  neighbours — Obsidian's local graph). Positions carry across rebuilds by
  note id; `pinned` nodes are never moved by layout/recentre.
- `src/state.rs` — vault state + open/new/delete/rename/open-target actions,
  `TextEdit` document, 800 ms debounced `flush_save`, `Pane` (Preview/Graph)
  - sidebar toggle, graph pan/zoom/drag/click handlers, derived
    stats/preview/backlinks.
- `src/theme.rs` — Linear palette via `Kit::from_palette_focus` (same as the
  sibling `rune` apps in open.colors/open.deck/open.pad).
- `src/view.rs` — sidebar (`TextInput` filter, `SidebarRow`/`SidebarSection`,
  inline rename via `SidebarRow::renaming`, hover-close delete),
  `CodeEditor` pane, `Markdown` preview / `Shape`-canvas graph pane,
  Preview/Graph switch, delete-confirm `Dialog`, status line.

## Conventions

- Standalone crate: `packages/apps/desktop/rune` is in the root workspace
  `exclude` list and has its own committed `Cargo.lock` — Rune is pinned by
  git revision, so it must not join the `crates/*` workspace (that would pull
  the whole Rune tree into `cargo build --workspace` and the llvm-cov gate).
- Rune and rune-kit pin the same rev (`be1ddc9…`); update both together.
- Features: `syntax`, `markdown`, `code-editor`, `shell-layout` (sidebar).
- The editor is `CodeEditor` over a `TextEdit`; `Enter` inserts a newline with
  auto-indent (default `handle_enter`). The preview is
  `Markdown::borrowed().build_str(&k, &s.preview_src)` — zero-copy per frame;
  `preview_src` is `wiki::to_markdown(doc.text)`, refreshed in
  `State::refresh_derived`. Do not switch back to `Markdown::new(String)`
  clones.
- `CodeEditor` needs an explicit pixel `height` for internal scrolling; the
  pane measures itself with `El::on_layout` → `State::editor_h`. Keep the
  0.5pt deadband in `set_editor_height`.
- Save ordering is load-bearing: every action that swaps notes
  (`open_note`, `new_note`, `open_target`, `confirm_delete`,
  `commit_rename`) calls `flush_save()` **before** mutating `notes`/`current`
  so pending edits can't land on the wrong file. `reload_notes` never touches
  the editor — callers load content explicitly.
- `SidebarRow` callbacks: `on_select` opens, `on_double_click` begins rename,
  `on_close` (hover ×) requests delete. `.key()` goes on the built `El`, not
  the row.
- Graph: `graph::build` is lazy — `refresh_derived` only sets `graph_stale`;
  `State::ensure_graph` rebuilds on `poll` wakes and graph gestures (never
  per-frame). Node index == note index. Screen transform is
  `pan + world * zoom`; `Drag::data_xy` carries per-gesture scratch (grab
  offset / last pan point). Click-vs-drag uses `Drag::dx/dy < 4pt`.
  `GraphScope::Local` filters drawing AND hit-testing through
  `State::graph_node_visible`/`graph_mask` — invisible nodes must stay
  unclickable (`node_at_if`).
- Preview links: `open-md-note:<target>` routes to `State::open_target`
  (create-if-missing); `http(s)`/`mailto` go to `tx.open_url`.
- Rune views are synchronous and single-threaded; all state lives in `State`.
  `poll` only runs on wakes — `note_edited` arms `tx.wake_after(SAVE_DEBOUNCE)`.
- Keep the 14pt spacer at the top of the view — it clears the macOS traffic
  lights (same convention as the sibling `rune` apps).
- `scripts/package-app.sh` stages a `.app` bundle (reuses the Tauri app's
  `icon.icns`, bundle id `io.github.hieudoanm.open-md.notes`, adhoc
  codesign); `install-local.sh` installs to `/Applications` and launches.
  A bare `cargo run` binary has no bundle → generic dock icon; use the
  scripts when the icon matters (same convention as open.pad).
- Vault resolution is build-profile dependent: debug → `../tauri/notes`
  (dev vault shared with the Tauri app), release → `<data-dir>/open-md/notes`.
  The installed `.app` therefore opens the release vault, not the dev one —
  point `OPEN_MD_VAULT_DIR` at the dev vault to share it.
- Tests live in `tests/` only — no `#[cfg(test)]` modules in `src/`.
- No Devin attribution in commits. Conventional Commits via commitlint.

## Validation

`cargo test`, `cargo clippy --all-targets -- -D warnings`, and
`cargo fmt -- --check` pass from this directory.
