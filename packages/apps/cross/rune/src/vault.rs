//! Vault: a directory of `.md` files — the same on-disk format the Tauri app
//! (`../tauri`) uses, so both apps share one vault.
//!
//! Resolution order mirrors `src-tauri/src/lib.rs`:
//! `OPEN_MD_VAULT_DIR` → `../tauri/notes` in debug builds →
//! `<data-dir>/open-md/notes` in release builds.

use std::fs;
use std::path::{Path, PathBuf};

/// One vault note: `id` is the file stem (`my-note` ↔ `my-note.md`), `title`
/// its humanized form, `content` the Markdown source.
#[derive(Debug, Clone)]
pub struct Note {
    pub id: String,
    pub title: String,
    pub content: String,
}

/// Where the vault lives, or why it could not be determined.
#[derive(Debug)]
pub enum VaultDir {
    Dir(PathBuf),
    Failed(String),
}

/// Resolves the vault directory without touching the filesystem.
pub fn vault_dir() -> VaultDir {
    if let Some(custom) = std::env::var_os("OPEN_MD_VAULT_DIR") {
        return VaultDir::Dir(PathBuf::from(custom));
    }

    if cfg!(debug_assertions) {
        // The committed dev vault shared with the Tauri app.
        let development_vault = Path::new(env!("CARGO_MANIFEST_DIR")).join("../tauri/notes");
        if development_vault.exists() {
            return VaultDir::Dir(development_vault);
        }
    }

    match dirs::data_dir() {
        Some(data_dir) => VaultDir::Dir(data_dir.join("open-md").join("notes")),
        None => VaultDir::Failed("could not determine the application data directory".into()),
    }
}

/// `system-design` → `System Design`.
pub fn title_from_id(id: &str) -> String {
    id.split('-')
        .filter(|part| !part.is_empty())
        .map(|part| {
            let mut chars = part.chars();
            match chars.next() {
                Some(first) => format!("{}{}", first.to_uppercase(), chars.as_str()),
                None => String::new(),
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

/// Note ids become file names — keep them to `[A-Za-z0-9_-]`, ≤160 chars.
pub fn valid_note_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 160
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

fn note_path(dir: &Path, id: &str) -> Result<PathBuf, String> {
    if !valid_note_id(id) {
        return Err(format!("invalid note id {id:?}"));
    }
    Ok(dir.join(format!("{id}.md")))
}

fn read_note(path: &Path) -> Result<Note, String> {
    let id = path
        .file_stem()
        .map(|stem| stem.to_string_lossy().to_string())
        .ok_or_else(|| format!("invalid note path {}", path.display()))?;
    let content =
        fs::read_to_string(path).map_err(|error| format!("read {}: {error}", path.display()))?;
    Ok(Note {
        title: title_from_id(&id),
        id,
        content,
    })
}

/// Creates the vault directory and seeds a `welcome.md` when it holds no
/// Markdown files at all (fresh install / empty data dir).
pub fn ensure_vault(dir: &Path, seed: &str) -> Result<(), String> {
    fs::create_dir_all(dir).map_err(|error| format!("create {}: {error}", dir.display()))?;

    let has_markdown = fs::read_dir(dir)
        .map_err(|error| format!("read {}: {error}", dir.display()))?
        .filter_map(Result::ok)
        .any(|entry| entry.path().extension().is_some_and(|ext| ext == "md"));

    if !has_markdown {
        let path = dir.join("welcome.md");
        fs::write(&path, seed).map_err(|error| format!("write {}: {error}", path.display()))?;
    }

    Ok(())
}

/// Loads every `*.md` file in `dir`, sorted by id (`index` first, matching the
/// Tauri vault order).
pub fn load_notes(dir: &Path) -> Result<Vec<Note>, String> {
    let mut paths = fs::read_dir(dir)
        .map_err(|error| format!("read {}: {error}", dir.display()))?
        .filter_map(Result::ok)
        .map(|entry| entry.path())
        .filter(|path| path.extension().is_some_and(|ext| ext == "md"))
        .collect::<Vec<_>>();
    paths.sort();

    let mut notes = paths
        .iter()
        .map(|path| read_note(path))
        .collect::<Result<Vec<_>, _>>()?;
    notes.sort_by(|a, b| match (a.id == "index", b.id == "index") {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.id.cmp(&b.id),
    });
    Ok(notes)
}

/// Writes `content` to `<dir>/<id>.md`.
pub fn save_note(dir: &Path, id: &str, content: &str) -> Result<(), String> {
    let path = note_path(dir, id)?;
    fs::write(&path, content).map_err(|error| format!("write {}: {error}", path.display()))
}

/// Deletes `<dir>/<id>.md`; a missing file is not an error.
pub fn delete_note(dir: &Path, id: &str) -> Result<(), String> {
    let path = note_path(dir, id)?;
    match fs::remove_file(&path) {
        Ok(()) => Ok(()),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(format!("delete {}: {error}", path.display())),
    }
}

/// Renames `<dir>/<old>.md` to `<dir>/<new>.md`.
pub fn rename_note(dir: &Path, old: &str, new: &str) -> Result<(), String> {
    let from = note_path(dir, old)?;
    let to = note_path(dir, new)?;
    fs::rename(&from, &to).map_err(|error| format!("rename {}: {error}", from.display()))
}
