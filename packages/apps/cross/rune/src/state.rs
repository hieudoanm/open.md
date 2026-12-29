//! Application state: the open note (`TextEdit`), the vault on disk, sidebar
//! filter/rename fields, and derived data (stats, preview source, backlinks).

use std::path::PathBuf;
use std::time::{Duration, Instant};

use rune::{Drag, Phase, PointerEvent, TextEdit, Tx, WheelEvent};

use crate::doc::{self, Stats};
use crate::graph::{self, Graph};
use crate::vault::{self, Note, VaultDir};
use crate::wiki;

/// Which pane fills the right-hand column.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Pane {
    Preview,
    Graph,
}

/// Graph scope: every note, or the open note's neighbourhood (Obsidian's
/// local graph).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GraphScope {
    Global,
    Local,
}

/// How long after the last keystroke the note is written to disk.
const SAVE_DEBOUNCE: Duration = Duration::from_millis(800);
/// How long a status notice stays visible.
const NOTICE_TTL: Duration = Duration::from_secs(4);
/// Fallback editor height (points) used for the first frame, before
/// `El::on_layout` reports the real pane size.
const DEFAULT_EDITOR_H: f32 = 560.0;

pub struct State {
    /// The current note's Markdown source — owned by the `CodeEditor`.
    pub doc: TextEdit,
    /// Word/char/line counts refreshed on every edit.
    pub stats: Stats,
    /// Height of the editor pane measured via `El::on_layout`; fed back into
    /// `CodeEditor::height` so the editor scrolls internally.
    pub editor_h: f32,

    /// Vault directory and its notes (`id` = file stem, `title` = humanized).
    pub vault_dir: PathBuf,
    pub vault_error: Option<String>,
    pub notes: Vec<Note>,
    /// Index into `notes` of the open note; `None` shows the empty editor.
    pub current: Option<usize>,

    /// Sidebar search text and the inline-rename field.
    pub filter: TextEdit,
    pub rename_edit: TextEdit,
    pub rename_index: Option<usize>,

    /// Wikilink-rewritten Markdown for the preview (cached per edit).
    pub preview_src: String,
    /// Indices of notes linking to the current one.
    pub backlinks: Vec<usize>,

    /// Vault sidebar visibility and right-pane mode (preview vs graph).
    pub sidebar_open: bool,
    pub pane: Pane,

    /// Link graph: rebuilt lazily via [`State::ensure_graph`] when
    /// `graph_stale`; positions persist across rebuilds by note id.
    pub graph: Graph,
    pub graph_stale: bool,
    /// Canvas size in points, from `El::on_layout`.
    pub graph_size: [f32; 2],
    /// Node under the pointer, pan offset, zoom, and in-flight gestures.
    pub graph_hover: Option<usize>,
    pub graph_pan: [f32; 2],
    pub graph_zoom: f32,
    pub graph_drag_node: Option<usize>,
    pub graph_panning: bool,
    /// Global graph vs the open note's local neighbourhood.
    pub graph_scope: GraphScope,

    /// Debounced save state.
    pub dirty: bool,
    pub last_edit: Instant,
    /// Transient status line (`Some((message, shown_at))`).
    pub notice: Option<(String, Instant)>,
    /// Note pending delete confirmation.
    pub delete_index: Option<usize>,
    /// Light/dark override; `System` follows the OS appearance.
    pub theme: ThemeMode,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ThemeMode {
    System,
    Light,
    Dark,
}

impl ThemeMode {
    /// `RUNE_THEME=light|dark|system` overrides the OS appearance (used by e2e).
    pub fn from_env() -> Self {
        match std::env::var("RUNE_THEME").as_deref() {
            Ok("light") => Self::Light,
            Ok("dark") => Self::Dark,
            _ => Self::System,
        }
    }

    pub fn effective(self, system_dark: bool) -> bool {
        match self {
            Self::System => system_dark,
            Self::Light => false,
            Self::Dark => true,
        }
    }

    pub fn cycle(self) -> Self {
        match self {
            Self::System => Self::Light,
            Self::Light => Self::Dark,
            Self::Dark => Self::System,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::System => "Auto",
            Self::Light => "Light",
            Self::Dark => "Dark",
        }
    }
}

impl State {
    pub fn new() -> Self {
        let mut state = Self {
            doc: TextEdit::new(doc::SEED),
            stats: doc::stats(doc::SEED),
            editor_h: DEFAULT_EDITOR_H,
            vault_dir: PathBuf::new(),
            vault_error: None,
            notes: Vec::new(),
            current: None,
            filter: TextEdit::default(),
            rename_edit: TextEdit::default(),
            rename_index: None,
            preview_src: String::new(),
            backlinks: Vec::new(),
            sidebar_open: true,
            pane: Pane::Preview,
            graph: Graph::default(),
            graph_stale: true,
            graph_size: [0.0, 0.0],
            graph_hover: None,
            graph_pan: [0.0, 0.0],
            graph_zoom: 1.0,
            graph_drag_node: None,
            graph_panning: false,
            graph_scope: GraphScope::Global,
            dirty: false,
            last_edit: Instant::now(),
            notice: None,
            delete_index: None,
            theme: ThemeMode::from_env(),
        };
        state.open_vault();
        if let Some(i) = state.current {
            state.load_note_content(i);
        }
        // `OPEN_MD_PANE=graph` deep-links the right pane (e2e).
        if std::env::var("OPEN_MD_PANE").as_deref() == Ok("graph") {
            state.pane = Pane::Graph;
        }
        state.refresh_derived();
        state
    }

    /// Resolves the vault dir, seeds it if empty, and loads the notes.
    fn open_vault(&mut self) {
        match vault::vault_dir() {
            VaultDir::Dir(dir) => {
                self.vault_dir = dir;
                if let Err(error) = vault::ensure_vault(&self.vault_dir, doc::SEED) {
                    self.vault_error = Some(error);
                    return;
                }
                self.reload_notes();
            }
            VaultDir::Failed(error) => {
                self.vault_error = Some(error);
            }
        }
    }

    /// Reloads the note list from disk and re-points `current` at the same
    /// note id when it still exists (`index` first, then the first note).
    /// Never touches the editor — callers decide when to load content.
    fn reload_notes(&mut self) {
        let current_id = self
            .current
            .and_then(|i| self.notes.get(i))
            .map(|n| n.id.clone());
        match vault::load_notes(&self.vault_dir) {
            Ok(notes) => {
                self.notes = notes;
                self.current = current_id
                    .and_then(|id| self.notes.iter().position(|n| n.id == id))
                    .or_else(|| self.notes.iter().position(|n| n.id == "index"))
                    .or(if self.notes.is_empty() { None } else { Some(0) });
            }
            Err(error) => self.vault_error = Some(error),
        }
    }

    /// Copies a note's content into the editor without touching disk state.
    fn load_note_content(&mut self, i: usize) {
        if let Some(note) = self.notes.get(i) {
            self.doc = TextEdit::new(note.content.clone());
            self.dirty = false;
        }
    }

    /// Opens note `i`, flushing any pending save of the current note first.
    pub fn open_note(&mut self, i: usize) {
        if self.current == Some(i) || i >= self.notes.len() {
            return;
        }
        self.flush_save();
        self.current = Some(i);
        self.load_note_content(i);
        self.refresh_derived();
    }

    /// Creates `untitled.md` (or the next free variant) and opens it.
    pub fn new_note(&mut self) {
        self.flush_save();
        let id = wiki::unique_id("Untitled", &self.notes);
        let content = "# Untitled\n\n".to_string();
        match vault::save_note(&self.vault_dir, &id, &content) {
            Ok(()) => {
                self.reload_notes();
                if let Some(i) = self.notes.iter().position(|n| n.id == id) {
                    self.open_note(i);
                }
                self.set_notice(format!("Created {id}"));
            }
            Err(error) => self.set_notice(error),
        }
    }

    /// Opens the note a `[[target]]` refers to, creating it when missing —
    /// Obsidian's "unresolved link creates the note" behaviour.
    pub fn open_target(&mut self, target: &str) {
        let target = wiki::note_target(target).trim();
        if target.is_empty() {
            return;
        }
        if let Some(i) = wiki::find_by_target(&self.notes, target) {
            self.open_note(i);
            return;
        }
        self.flush_save();
        let id = wiki::unique_id(target, &self.notes);
        let content = format!("# {}\n\n", vault::title_from_id(&id));
        match vault::save_note(&self.vault_dir, &id, &content) {
            Ok(()) => {
                self.reload_notes();
                if let Some(i) = self.notes.iter().position(|n| n.id == id) {
                    self.open_note(i);
                }
                self.set_notice(format!("Created {}", vault::title_from_id(&id)));
            }
            Err(error) => self.set_notice(error),
        }
    }

    /// Routes a preview link click: `open-md-note:` targets navigate inside
    /// the vault, everything else opens in the system browser.
    pub fn handle_link(&mut self, url: &str, tx: &mut Tx) {
        if let Some(target) = wiki::target_from_href(url) {
            self.open_target(&target);
        } else if url.starts_with("http://")
            || url.starts_with("https://")
            || url.starts_with("mailto:")
        {
            let _ = tx.open_url(url);
        }
    }

    /// Arms the delete-confirmation dialog for note `i`.
    pub fn request_delete(&mut self, i: usize) {
        if i < self.notes.len() {
            self.delete_index = Some(i);
        }
    }

    pub fn cancel_delete(&mut self) {
        self.delete_index = None;
    }

    /// Deletes the confirmed note and opens a neighbour (or none).
    pub fn confirm_delete(&mut self) {
        let Some(i) = self.delete_index.take() else {
            return;
        };
        let Some(note) = self.notes.get(i).cloned() else {
            return;
        };
        let was_current = self.current == Some(i);
        self.flush_save();
        match vault::delete_note(&self.vault_dir, &note.id) {
            Ok(()) => {
                self.set_notice(format!("Deleted {}", note.title));
                self.reload_notes();
                if was_current {
                    match self.current {
                        Some(cur) => self.load_note_content(cur),
                        None => self.doc = TextEdit::default(),
                    }
                }
                self.refresh_derived();
            }
            Err(error) => self.set_notice(error),
        }
    }

    /// Starts inline rename of note `i` (double-click on its sidebar row).
    pub fn begin_rename(&mut self, i: usize) {
        let Some(note) = self.notes.get(i) else {
            return;
        };
        self.rename_index = Some(i);
        self.rename_edit = TextEdit::new(note.title.clone());
        let len = self.rename_edit.text.len();
        self.rename_edit.anchor = len;
        self.rename_edit.focus = len;
        self.rename_edit.focused = true;
    }

    pub fn cancel_rename(&mut self) {
        self.rename_index = None;
    }

    /// Commits the rename: the file is renamed to the slug of the new title.
    pub fn commit_rename(&mut self) {
        let Some(i) = self.rename_index.take() else {
            return;
        };
        let title = self.rename_edit.text.trim().to_string();
        let Some(old) = self.notes.get(i).cloned() else {
            return;
        };
        if title.is_empty() {
            return;
        }
        let new_id = wiki::unique_id(&title, &self.notes);
        if new_id == old.id {
            return;
        }
        let was_current = self.current == Some(i);
        self.flush_save();
        match vault::rename_note(&self.vault_dir, &old.id, &new_id) {
            Ok(()) => {
                self.reload_notes();
                if was_current {
                    // The doc already holds the note's content — just re-point
                    // `current` at the renamed file.
                    self.current = self.notes.iter().position(|n| n.id == new_id);
                }
                self.refresh_derived();
                self.set_notice(format!("Renamed to {}", vault::title_from_id(&new_id)));
            }
            Err(error) => self.set_notice(error),
        }
    }

    /// Recomputes stats, the preview source, backlinks, and marks the link
    /// graph stale after an edit or note switch.
    pub fn refresh_derived(&mut self) {
        self.stats = doc::stats(&self.doc.text);
        self.preview_src = wiki::to_markdown(&self.doc.text);
        self.backlinks = self
            .current
            .map(|i| wiki::backlinks(&self.notes, i))
            .unwrap_or_default();
        self.graph_stale = true;
    }

    pub fn toggle_sidebar(&mut self) {
        self.sidebar_open = !self.sidebar_open;
    }

    pub fn set_pane(&mut self, pane: Pane) {
        self.pane = pane;
        if pane == Pane::Graph {
            self.ensure_graph();
        }
    }

    /// Rebuilds the link graph when `graph_stale`. Runs on `poll` wakes and
    /// before any graph gesture, so it stays off the per-frame path.
    pub fn ensure_graph(&mut self) {
        if !self.graph_stale {
            return;
        }
        let (w, h) = if self.graph_size[0] > 1.0 && self.graph_size[1] > 1.0 {
            (self.graph_size[0], self.graph_size[1])
        } else {
            (800.0, 600.0)
        };
        self.graph = graph::build(&self.notes, &self.graph, w, h);
        self.graph_stale = false;
    }

    /// Re-settles the layout from current positions (the "Re-layout" action).
    pub fn relayout_graph(&mut self) {
        self.ensure_graph();
        if self.graph.nodes.is_empty() {
            return;
        }
        let (w, h) = if self.graph_size[0] > 1.0 {
            (self.graph_size[0], self.graph_size[1])
        } else {
            (800.0, 600.0)
        };
        self.graph.layout(w, h);
    }

    /// Records the graph canvas size; re-centres the layout on resize.
    pub fn set_graph_size(&mut self, w: f32, h: f32) {
        if w <= 1.0 || h <= 1.0 {
            return;
        }
        let changed = (w - self.graph_size[0]).abs() > 1.0 || (h - self.graph_size[1]).abs() > 1.0;
        self.graph_size = [w, h];
        self.ensure_graph();
        if changed && !self.graph.nodes.is_empty() {
            self.graph.recentre(w, h);
        }
    }

    /// World → screen: `screen = pan + world * zoom`.
    pub fn graph_to_screen(&self, x: f32, y: f32) -> (f32, f32) {
        (
            self.graph_pan[0] + x * self.graph_zoom,
            self.graph_pan[1] + y * self.graph_zoom,
        )
    }

    fn graph_to_world(&self, sx: f32, sy: f32) -> (f32, f32) {
        (
            (sx - self.graph_pan[0]) / self.graph_zoom,
            (sy - self.graph_pan[1]) / self.graph_zoom,
        )
    }

    /// Whether node `i` is drawn in the current graph scope.
    pub fn graph_node_visible(&self, i: usize) -> bool {
        match self.graph_scope {
            GraphScope::Global => true,
            GraphScope::Local => self
                .current
                .is_some_and(|c| i == c || self.graph.connected(c, i)),
        }
    }

    /// Local-graph node mask for the view (all-true in global scope).
    pub fn graph_mask(&self) -> Vec<bool> {
        match self.graph_scope {
            GraphScope::Global => vec![true; self.graph.nodes.len()],
            GraphScope::Local => self.graph.local_mask(self.current),
        }
    }

    pub fn set_graph_scope(&mut self, scope: GraphScope) {
        self.graph_scope = scope;
        self.graph_hover = None;
    }

    /// Pointer moved over the graph canvas (screen coords) — updates hover.
    pub fn graph_hover_at(&mut self, event: &PointerEvent) {
        self.ensure_graph();
        let (wx, wy) = self.graph_to_world(event.x, event.y);
        self.graph_hover = self
            .graph
            .node_at_if(wx, wy, 4.0, |i| self.graph_node_visible(i));
    }

    /// Pointer gesture on the graph canvas: drag a node to pin it, drag
    /// empty space to pan, click a node to open its note.
    pub fn graph_pointer(&mut self, d: &mut Drag) {
        match d.phase {
            Phase::Down => {
                self.ensure_graph();
                let (wx, wy) = self.graph_to_world(d.x, d.y);
                if let Some(i) = self
                    .graph
                    .node_at_if(wx, wy, 6.0, |i| self.graph_node_visible(i))
                {
                    self.graph_drag_node = Some(i);
                    self.graph_panning = false;
                    // Grab offset in world space, kept in Drag::data_xy.
                    d.data_xy = [wx - self.graph.nodes[i].x, wy - self.graph.nodes[i].y];
                } else {
                    self.graph_drag_node = None;
                    self.graph_panning = true;
                    d.data_xy = [d.x, d.y];
                }
            }
            Phase::Move => {
                if let Some(i) = self.graph_drag_node {
                    let (wx, wy) = self.graph_to_world(d.x, d.y);
                    if let Some(node) = self.graph.nodes.get_mut(i) {
                        node.x = wx - d.data_xy[0];
                        node.y = wy - d.data_xy[1];
                        node.pinned = true;
                    }
                } else if self.graph_panning {
                    self.graph_pan[0] += d.x - d.data_xy[0];
                    self.graph_pan[1] += d.y - d.data_xy[1];
                    d.data_xy = [d.x, d.y];
                }
            }
            Phase::Up => {
                if let Some(i) = self.graph_drag_node.take() {
                    // Barely moved = click → open the note (node index ==
                    // note index).
                    if !d.cancelled && d.dx.hypot(d.dy) < 4.0 {
                        self.open_note(i);
                    }
                }
                self.graph_panning = false;
            }
        }
    }

    /// Trackpad/mouse wheel over the graph: zoom around the cursor.
    pub fn graph_wheel(&mut self, event: &WheelEvent) {
        let factor = if event.dy < 0.0 { 1.15 } else { 1.0 / 1.15 };
        let zoom = (self.graph_zoom * factor).clamp(0.25, 4.0);
        if (zoom - self.graph_zoom).abs() < f32::EPSILON {
            return;
        }
        // Keep the world point under the cursor fixed:
        // sx = pan + world * zoom  ⇒  pan' = sx - world * zoom'.
        let wx = (event.x - self.graph_pan[0]) / self.graph_zoom;
        let wy = (event.y - self.graph_pan[1]) / self.graph_zoom;
        self.graph_pan[0] = event.x - wx * zoom;
        self.graph_pan[1] = event.y - wy * zoom;
        self.graph_zoom = zoom;
    }

    /// Records an edit: refreshes derived data and arms the debounced save.
    pub fn note_edited(&mut self, tx: &mut Tx) {
        self.refresh_derived();
        if self.current.is_some() {
            self.dirty = true;
            self.last_edit = Instant::now();
            tx.wake_after(SAVE_DEBOUNCE);
        }
    }

    /// Writes the current note to disk when the debounce has elapsed.
    /// Returns `true` while a save is still pending (keeps `poll` waking).
    pub fn poll_save(&mut self) -> bool {
        if !self.dirty {
            return false;
        }
        if self.last_edit.elapsed() >= SAVE_DEBOUNCE {
            self.flush_save();
            return false;
        }
        true
    }

    /// Writes the editor content over the note's file and updates the
    /// in-memory copy. Called by the debounce, note switches, and deletes.
    pub fn flush_save(&mut self) {
        if !self.dirty || self.vault_dir.as_os_str().is_empty() {
            self.dirty = false;
            return;
        }
        self.dirty = false;
        let Some(i) = self.current else { return };
        let Some(note) = self.notes.get_mut(i) else {
            return;
        };
        match vault::save_note(&self.vault_dir, &note.id, &self.doc.text) {
            Ok(()) => note.content = self.doc.text.clone(),
            Err(error) => self.set_notice(error),
        }
    }

    pub fn set_notice(&mut self, message: impl Into<String>) {
        self.notice = Some((message.into(), Instant::now()));
    }

    /// Records the editor pane's laid-out height (0.5pt deadband).
    pub fn set_editor_height(&mut self, h: f32) {
        if h.is_finite() && h > 0.0 && (h - self.editor_h).abs() > 0.5 {
            self.editor_h = h;
        }
    }

    /// Note indices matching the sidebar filter (title or id substring,
    /// case-insensitive); all notes when the filter is empty.
    pub fn filtered_notes(&self) -> Vec<usize> {
        let query = self.filter.text.trim().to_lowercase();
        self.notes
            .iter()
            .enumerate()
            .filter(|(_, note)| {
                query.is_empty()
                    || note.title.to_lowercase().contains(&query)
                    || note.id.contains(&query)
            })
            .map(|(i, _)| i)
            .collect()
    }

    /// Polls once per wake: flushes due saves, expires notices, refreshes
    /// the link graph. Returns `true` when visible state changed.
    pub fn poll(&mut self) -> bool {
        self.ensure_graph();
        let mut changed = false;
        if self.poll_save() {
            changed = true;
        }
        if let Some((_, at)) = &self.notice {
            if at.elapsed() >= NOTICE_TTL {
                self.notice = None;
                changed = true;
            }
        }
        changed
    }
}

impl Default for State {
    fn default() -> Self {
        Self::new()
    }
}
