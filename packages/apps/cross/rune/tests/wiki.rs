use open_md_notes::vault::Note;
use open_md_notes::wiki::{self, NOTE_SCHEME};

fn note(id: &str, content: &str) -> Note {
    Note {
        id: id.to_string(),
        title: open_md_notes::vault::title_from_id(id),
        content: content.to_string(),
    }
}

#[test]
fn title_to_id_matches_tauri_slug() {
    assert_eq!(wiki::title_to_id("System Design"), "system-design");
    assert_eq!(wiki::title_to_id("Café Menu"), "cafe-menu");
    assert_eq!(wiki::title_to_id("  Spaces  "), "spaces");
    assert_eq!(wiki::title_to_id("a--b"), "a-b");
    assert_eq!(wiki::title_to_id(""), "");
}

#[test]
fn note_target_strips_section() {
    assert_eq!(wiki::note_target("System Design#Intro"), "System Design");
    assert_eq!(wiki::note_target("Plain"), "Plain");
}

#[test]
fn extract_targets_finds_links() {
    let targets = wiki::extract_targets("see [[Alpha]] and [[Beta|the beta]] plus [[Gamma#Part]]");
    assert_eq!(targets, vec!["Alpha", "Beta", "Gamma#Part"]);
}

#[test]
fn extract_targets_skips_embeds_and_code() {
    let src = "![[embed]] and `[[inline]]`\n\n```\n[[fenced]]\n```\n\n[[real]]";
    assert_eq!(wiki::extract_targets(src), vec!["real"]);
}

#[test]
fn to_markdown_rewrites_wikilinks() {
    let out = wiki::to_markdown("go to [[System Design|the doc]] now");
    assert_eq!(
        out,
        format!("go to [the doc]({NOTE_SCHEME}System%20Design) now")
    );
}

#[test]
fn to_markdown_keeps_alias_default_and_escapes() {
    let out = wiki::to_markdown("[[A]] and [[B(c)]]");
    assert!(out.contains(&format!("[A]({NOTE_SCHEME}A)")));
    assert!(out.contains(&format!("[B(c)]({NOTE_SCHEME}B%28c%29)")));
}

#[test]
fn to_markdown_leaves_code_alone() {
    let src = "```md\n[[not a link]]\n```\n\n`[[inline]]`\n\n[[yes]]";
    let out = wiki::to_markdown(src);
    assert!(out.contains("[[not a link]]"));
    assert!(out.contains("`[[inline]]`"));
    assert!(out.contains(&format!("[yes]({NOTE_SCHEME}yes)")));
}

#[test]
fn href_roundtrip() {
    let href = format!("{NOTE_SCHEME}System%20Design");
    assert_eq!(wiki::target_from_href(&href), Some("System Design".into()));
    assert_eq!(wiki::target_from_href("https://example.com"), None);
    assert_eq!(wiki::target_from_href("#note/x"), None);
}

#[test]
fn href_roundtrip_non_ascii() {
    let href = format!("{NOTE_SCHEME}Café");
    assert_eq!(wiki::target_from_href(&href), Some("Café".into()));
}

#[test]
fn unmatched_backtick_does_not_swallow_document() {
    let src = "a ` stray tick\n\n[[Real Link]]";
    assert_eq!(wiki::extract_targets(src), vec!["Real Link"]);
    let out = wiki::to_markdown(src);
    assert!(out.contains(&format!("[Real Link]({NOTE_SCHEME}Real%20Link)")));
}

#[test]
fn backticks_inside_fence_are_opaque() {
    let src = "```md\n`tick` and [[fenced]]\n```\n\n[[real]]";
    assert_eq!(wiki::extract_targets(src), vec!["real"]);
    let out = wiki::to_markdown(src);
    assert!(out.contains("`tick` and [[fenced]]"));
    assert!(out.contains(&format!("[real]({NOTE_SCHEME}real)")));
}

#[test]
fn find_by_target_matches_ids() {
    let notes = vec![note("system-design", ""), note("other", "")];
    assert_eq!(wiki::find_by_target(&notes, "System Design"), Some(0));
    assert_eq!(wiki::find_by_target(&notes, "system-design#part"), Some(0));
    assert_eq!(wiki::find_by_target(&notes, "Missing"), None);
}

#[test]
fn unique_id_suffixes_collisions() {
    let notes = vec![note("untitled", ""), note("untitled-2", "")];
    assert_eq!(wiki::unique_id("Untitled", &notes), "untitled-3");
    assert_eq!(wiki::unique_id("Brand New", &notes), "brand-new");
    assert_eq!(wiki::unique_id("   ", &notes), "untitled-3");
}

#[test]
fn backlinks_finds_incoming_links() {
    let notes = vec![
        note("alpha", "links to [[Beta]]"),
        note("beta", "# Beta\n"),
        note("gamma", "links to [[Alpha]] and [[Beta]]"),
    ];
    // beta is index 1; alpha and gamma link to it.
    assert_eq!(wiki::backlinks(&notes, 1), vec![0, 2]);
    // alpha is index 0; only gamma links to it.
    assert_eq!(wiki::backlinks(&notes, 0), vec![2]);
    // Self-links are ignored.
    let notes = vec![note("selfish", "[[Selfish]]")];
    assert!(wiki::backlinks(&notes, 0).is_empty());
}
