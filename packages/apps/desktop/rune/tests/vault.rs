use std::fs;
use std::path::PathBuf;

use open_md_notes::vault::{self, Note};

fn temp_vault(name: &str) -> PathBuf {
    let dir =
        std::env::temp_dir().join(format!("open-md-notes-test-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap();
    dir
}

fn note(id: &str, content: &str) -> Note {
    Note {
        id: id.to_string(),
        title: vault::title_from_id(id),
        content: content.to_string(),
    }
}

#[test]
fn title_from_id_humanizes() {
    assert_eq!(vault::title_from_id("system-design"), "System Design");
    assert_eq!(vault::title_from_id("index"), "Index");
    assert_eq!(vault::title_from_id("a--b"), "A B");
}

#[test]
fn valid_ids() {
    assert!(vault::valid_note_id("my-note_2"));
    assert!(!vault::valid_note_id(""));
    assert!(!vault::valid_note_id("has space"));
    assert!(!vault::valid_note_id("dot.md"));
    assert!(!vault::valid_note_id(&"x".repeat(161)));
}

#[test]
fn save_load_delete_roundtrip() {
    let dir = temp_vault("roundtrip");
    vault::save_note(&dir, "hello-world", "# Hello\n").unwrap();
    vault::save_note(&dir, "index", "# Home\n").unwrap();

    let notes = vault::load_notes(&dir).unwrap();
    assert_eq!(notes.len(), 2);
    // `index` sorts first, matching the Tauri vault.
    assert_eq!(notes[0].id, "index");
    assert_eq!(notes[1].title, "Hello World");
    assert_eq!(notes[1].content, "# Hello\n");

    vault::rename_note(&dir, "hello-world", "hi").unwrap();
    let notes = vault::load_notes(&dir).unwrap();
    assert!(notes.iter().any(|n| n.id == "hi"));

    vault::delete_note(&dir, "hi").unwrap();
    vault::delete_note(&dir, "hi").unwrap(); // idempotent
    assert_eq!(vault::load_notes(&dir).unwrap().len(), 1);
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn ensure_vault_seeds_once() {
    let dir = temp_vault("seed");
    vault::ensure_vault(&dir, "# Welcome\n").unwrap();
    vault::ensure_vault(&dir, "# Other\n").unwrap();
    let notes = vault::load_notes(&dir).unwrap();
    assert_eq!(notes.len(), 1);
    assert_eq!(notes[0].id, "welcome");
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn save_note_rejects_bad_ids() {
    let dir = temp_vault("badid");
    assert!(vault::save_note(&dir, "../escape", "x").is_err());
    assert!(vault::save_note(&dir, "has space", "x").is_err());
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn note_helper_builds_fields() {
    let n = note("my-note", "# Hi\n");
    assert_eq!(n.id, "my-note");
    assert_eq!(n.title, "My Note");
    assert_eq!(n.content, "# Hi\n");
}
