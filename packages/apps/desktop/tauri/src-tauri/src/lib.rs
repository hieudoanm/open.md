use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::SystemTime;

const SEED_NOTES: &[(&str, &str)] = &[
    (
        "index",
        include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../notes/index.md")),
    ),
    (
        "ai-unslop-design",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/ai-unslop-design.md"
        )),
    ),
    (
        "assets-starter",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/assets-starter.md"
        )),
    ),
    (
        "big-3-platform",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/big-3-platform.md"
        )),
    ),
    (
        "colour-system",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/colour-system.md"
        )),
    ),
    (
        "free-open-code-models",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/free-open-code-models.md"
        )),
    ),
    (
        "from-tokens-to-llm",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/from-tokens-to-llm.md"
        )),
    ),
    (
        "graphic-design-styles",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/graphic-design-styles.md"
        )),
    ),
    (
        "neuroimaging",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/neuroimaging.md"
        )),
    ),
    (
        "open-source-launch-checklist",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/open-source-launch-checklist.md"
        )),
    ),
    (
        "system-design",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/system-design.md"
        )),
    ),
    (
        "variants-vs-properties",
        include_str!(concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../notes/variants-vs-properties.md"
        )),
    ),
];

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultNote {
    pub id: String,
    pub title: String,
    pub content: String,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultSnapshot {
    pub notes: Vec<VaultNote>,
    pub path: String,
}

fn title_from_id(id: &str) -> String {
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

fn valid_note_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 160
        && id
            .chars()
            .all(|c| c.is_alphanumeric() || c == '-' || c == '_')
}

fn vault_dir() -> Result<PathBuf, String> {
    if let Some(custom) = std::env::var_os("OPEN_MD_VAULT_DIR") {
        return Ok(PathBuf::from(custom));
    }

    if cfg!(debug_assertions) {
        let development_vault = Path::new(env!("CARGO_MANIFEST_DIR")).join("../notes");
        if development_vault.exists() {
            return Ok(development_vault);
        }
    }

    let data_dir = dirs::data_dir().ok_or("could not determine the application data directory")?;
    Ok(data_dir.join("open-md").join("notes"))
}

fn ensure_vault(dir: &Path) -> Result<(), String> {
    fs::create_dir_all(dir).map_err(|error| format!("create {}: {error}", dir.display()))?;

    let has_markdown = fs::read_dir(dir)
        .map_err(|error| format!("read {}: {error}", dir.display()))?
        .filter_map(Result::ok)
        .any(|entry| entry.path().extension().is_some_and(|ext| ext == "md"));

    if !has_markdown {
        for (id, content) in SEED_NOTES {
            let path = dir.join(format!("{id}.md"));
            fs::write(&path, content)
                .map_err(|error| format!("write {}: {error}", path.display()))?;
        }
    }

    Ok(())
}

fn timestamp_millis(result: std::io::Result<SystemTime>) -> u64 {
    result
        .ok()
        .and_then(|time| time.duration_since(SystemTime::UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

fn read_note(path: &Path) -> Result<VaultNote, String> {
    let id = path
        .file_stem()
        .map(|stem| stem.to_string_lossy().to_string())
        .ok_or_else(|| format!("invalid note path {}", path.display()))?;
    let content =
        fs::read_to_string(path).map_err(|error| format!("read {}: {error}", path.display()))?;
    let metadata =
        fs::metadata(path).map_err(|error| format!("stat {}: {error}", path.display()))?;
    let updated_at = timestamp_millis(metadata.modified());
    let created_at = timestamp_millis(metadata.created());

    Ok(VaultNote {
        title: title_from_id(&id),
        id,
        content,
        created_at,
        updated_at,
    })
}

fn note_path(dir: &Path, id: &str) -> Result<PathBuf, String> {
    if !valid_note_id(id) {
        return Err(format!("invalid note id {id:?}"));
    }
    Ok(dir.join(format!("{id}.md")))
}

fn load_notes_from(dir: &Path) -> Result<Vec<VaultNote>, String> {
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

#[tauri::command]
fn load_vault() -> Result<VaultSnapshot, String> {
    let dir = vault_dir()?;
    ensure_vault(&dir)?;
    let notes = load_notes_from(&dir)?;
    Ok(VaultSnapshot {
        notes,
        path: dir.to_string_lossy().to_string(),
    })
}

#[tauri::command]
fn save_vault_note(id: String, content: String) -> Result<VaultNote, String> {
    let dir = vault_dir()?;
    ensure_vault(&dir)?;
    let path = note_path(&dir, &id)?;
    fs::write(&path, content).map_err(|error| format!("write {}: {error}", path.display()))?;
    read_note(&path)
}

#[tauri::command]
fn delete_vault_note(id: String) -> Result<(), String> {
    let dir = vault_dir()?;
    let path = note_path(&dir, &id)?;
    if path.exists() {
        fs::remove_file(&path).map_err(|error| format!("delete {}: {error}", path.display()))?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            load_vault,
            save_vault_note,
            delete_vault_note
        ])
        .run(tauri::generate_context!())
        .expect("error while running open-md notes");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_dir(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!("open-md-desktop-{name}-{}", std::process::id()))
    }

    #[test]
    fn note_ids_reject_path_traversal() {
        assert!(valid_note_id("system-design"));
        assert!(valid_note_id("unicode-"));
        assert!(!valid_note_id("../secret"));
        assert!(!valid_note_id("nested/note"));
        assert!(!valid_note_id(""));
    }

    #[test]
    fn titles_are_humanized_from_file_names() {
        assert_eq!(title_from_id("system-design"), "System Design");
        assert_eq!(title_from_id("ai-unslop-design"), "Ai Unslop Design");
    }

    #[test]
    fn loads_markdown_notes_with_index_first() {
        let dir = test_dir("load-notes");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("zettel.md"), "# Zettel\n").unwrap();
        fs::write(dir.join("index.md"), "# Index\n").unwrap();
        fs::write(dir.join("ignored.txt"), "not a note").unwrap();

        let notes = load_notes_from(&dir).unwrap();
        assert_eq!(
            notes
                .iter()
                .map(|note| note.id.as_str())
                .collect::<Vec<_>>(),
            ["index", "zettel"]
        );
        assert_eq!(notes[0].title, "Index");

        fs::remove_dir_all(&dir).unwrap();
    }
}
