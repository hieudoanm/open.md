//! Wiki-style `[[links]]` — a port of the Tauri app's `wikilinks.ts`.
//!
//! `[[Target]]` and `[[Target|alias]]` are Obsidian-style note links. For the
//! preview they are rewritten to ordinary Markdown links carrying an
//! `open-md-note:` destination; clicking one opens (or creates) the note.
//! Fenced code blocks and inline code spans are left untouched.

use unicode_normalization::UnicodeNormalization;

use crate::vault::Note;

/// URL scheme the preview transform emits for note links.
pub const NOTE_SCHEME: &str = "open-md-note:";

/// `[[Target]]` / `[[Target|alias]]` targets, in order of appearance.
/// `![[embeds]]` are skipped, as are links inside code.
pub fn extract_targets(content: &str) -> Vec<String> {
    let mut targets = Vec::new();
    for_each_wikilink(content, |target, _label| targets.push(target));
    targets
}

/// `System Design` → `system-design` — NFKD, diacritics stripped,
/// lowercased, non-alphanumerics collapsed to `-`.
pub fn title_to_id(title: &str) -> String {
    title
        .nfkd()
        .filter(|c| unicode_normalization::char::canonical_combining_class(*c) == 0)
        .collect::<String>()
        .to_lowercase()
        .trim()
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .split('-')
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-")
}

/// `Target#Section` → `Target` — links may point at a heading inside a note.
pub fn note_target(target: &str) -> &str {
    target.split('#').next().unwrap_or(target).trim()
}

/// Percent-encodes the few characters that would break a Markdown link
/// destination (spaces, parens, `%`). Non-ASCII passes through, matching
/// `encodeURIComponent` closely enough for note titles.
fn encode_target(target: &str) -> String {
    let mut out = String::with_capacity(target.len());
    for c in target.chars() {
        match c {
            ' ' => out.push_str("%20"),
            '(' => out.push_str("%28"),
            ')' => out.push_str("%29"),
            '%' => out.push_str("%25"),
            _ => out.push(c),
        }
    }
    out
}

/// Reverses [`encode_target`].
fn decode_target(encoded: &str) -> String {
    let mut bytes = Vec::with_capacity(encoded.len());
    let mut chars = encoded.chars();
    while let Some(c) = chars.next() {
        if c == '%' {
            let h = chars.next().unwrap_or('0');
            let l = chars.next().unwrap_or('0');
            let hex = |c: char| c.to_digit(16).unwrap_or(0) as u8;
            bytes.push((hex(h) << 4) | hex(l));
        } else {
            let mut buf = [0u8; 4];
            bytes.extend_from_slice(c.encode_utf8(&mut buf).as_bytes());
        }
    }
    String::from_utf8_lossy(&bytes).into_owned()
}

/// Extracts the note target from a link the preview emitted
/// (`open-md-note:<encoded target>`); `None` for anything else.
pub fn target_from_href(href: &str) -> Option<String> {
    href.strip_prefix(NOTE_SCHEME).map(decode_target)
}

/// Finds the note a `[[target]]` refers to: `title_to_id` of the target
/// (minus any `#section`) compared against note ids.
pub fn find_by_target(notes: &[Note], target: &str) -> Option<usize> {
    let id = title_to_id(note_target(target));
    if id.is_empty() {
        return None;
    }
    notes.iter().position(|note| note.id == id)
}

/// First free id for `title`: `title-to-id`, then `-2`, `-3`, …
pub fn unique_id(title: &str, notes: &[Note]) -> String {
    let base = {
        let id = title_to_id(title);
        if id.is_empty() {
            "untitled".to_string()
        } else {
            id
        }
    };
    if !notes.iter().any(|note| note.id == base) {
        return base;
    }
    let mut index = 2;
    while notes
        .iter()
        .any(|note| note.id == format!("{base}-{index}"))
    {
        index += 1;
    }
    format!("{base}-{index}")
}

/// Indices of notes (other than `current`) whose content links to it.
pub fn backlinks(notes: &[Note], current: usize) -> Vec<usize> {
    let Some(current_note) = notes.get(current) else {
        return Vec::new();
    };
    notes
        .iter()
        .enumerate()
        .filter(|(i, _)| *i != current)
        .filter(|(_, note)| {
            extract_targets(&note.content)
                .iter()
                .any(|target| title_to_id(note_target(target)) == current_note.id)
        })
        .map(|(i, _)| i)
        .collect()
}

/// Calls `f(target, label)` for every `[[target]]` / `[[target|label]]`
/// outside fenced code blocks and inline code spans. `![[embeds]]` are
/// reported with their `!` intact in the source but skipped here.
fn for_each_wikilink(content: &str, mut f: impl FnMut(String, String)) {
    let bytes = content.as_bytes();
    let mut i = 0;
    let mut in_fence = false;
    let mut line_start = true;

    while i < bytes.len() {
        // Fence toggle: a line starting (after ≤3 spaces) with ``` or ~~~.
        if line_start {
            let mut j = i;
            let mut spaces = 0;
            while j < bytes.len() && bytes[j] == b' ' && spaces < 4 {
                j += 1;
                spaces += 1;
            }
            if spaces <= 3 && j + 2 < bytes.len() && (bytes[j] == b'`' || bytes[j] == b'~') {
                let marker = bytes[j];
                let mut k = j;
                while k < bytes.len() && bytes[k] == marker {
                    k += 1;
                }
                if k - j >= 3 {
                    in_fence = !in_fence;
                    // Skip to end of line.
                    while i < bytes.len() && bytes[i] != b'\n' {
                        i += 1;
                    }
                    continue;
                }
            }
        }

        match bytes[i] {
            b'\n' => {
                line_start = true;
                i += 1;
            }
            // Inside a fence everything is opaque — backticks included.
            b'`' if !in_fence => {
                // Skip an inline code span; an unmatched backtick only runs
                // to the end of the line so it can't swallow the document.
                let mut j = i + 1;
                while j < bytes.len() && bytes[j] != b'`' && bytes[j] != b'\n' {
                    j += 1;
                }
                i = if j < bytes.len() && bytes[j] == b'`' {
                    j + 1
                } else {
                    i + 1
                };
                line_start = false;
            }
            b'[' if !in_fence && i + 1 < bytes.len() && bytes[i + 1] == b'[' => {
                // `![[` embeds are left alone.
                let embed = i > 0 && bytes[i - 1] == b'!';
                if let Some(end) = find_close(&bytes[i + 2..]) {
                    let inner = &content[i + 2..i + 2 + end];
                    if !embed {
                        let (target, label) = match inner.split_once('|') {
                            Some((t, l)) => (t.trim(), l.trim()),
                            None => (inner.trim(), inner.trim()),
                        };
                        if !target.is_empty() {
                            f(target.to_string(), label.to_string());
                        }
                    }
                    i += 2 + end + 2;
                } else {
                    i += 2;
                }
                line_start = false;
            }
            _ => {
                line_start = false;
                // Advance one full UTF-8 char.
                i += utf8_len(bytes[i]);
            }
        }
    }
}

fn utf8_len(first: u8) -> usize {
    if first < 0x80 {
        1
    } else if first < 0xE0 {
        2
    } else if first < 0xF0 {
        3
    } else {
        4
    }
}

/// Byte offset of the first `]]` in `s`, or `None`.
fn find_close(s: &[u8]) -> Option<usize> {
    s.windows(2).position(|w| w == b"]]")
}

/// Rewrites `[[Target]]`/`[[Target|alias]]` outside code as
/// `[alias](open-md-note:Target)` for the Markdown preview.
pub fn to_markdown(content: &str) -> String {
    let mut out = String::with_capacity(content.len());
    let bytes = content.as_bytes();
    let mut i = 0;
    let mut in_fence = false;
    let mut line_start = true;

    while i < bytes.len() {
        if line_start {
            let mut j = i;
            let mut spaces = 0;
            while j < bytes.len() && bytes[j] == b' ' && spaces < 4 {
                j += 1;
                spaces += 1;
            }
            if spaces <= 3 && j + 2 < bytes.len() && (bytes[j] == b'`' || bytes[j] == b'~') {
                let marker = bytes[j];
                let mut k = j;
                while k < bytes.len() && bytes[k] == marker {
                    k += 1;
                }
                if k - j >= 3 {
                    in_fence = !in_fence;
                    while i < bytes.len() && bytes[i] != b'\n' {
                        out.push(bytes[i] as char);
                        i += 1;
                    }
                    continue;
                }
            }
        }

        match bytes[i] {
            b'\n' => {
                line_start = true;
                out.push('\n');
                i += 1;
            }
            b'`' if !in_fence => {
                let start = i;
                let mut j = i + 1;
                while j < bytes.len() && bytes[j] != b'`' && bytes[j] != b'\n' {
                    j += 1;
                }
                let end = if j < bytes.len() && bytes[j] == b'`' {
                    j + 1
                } else {
                    i + 1
                };
                out.push_str(&content[start..end]);
                i = end;
                line_start = false;
            }
            b'[' if !in_fence && i + 1 < bytes.len() && bytes[i + 1] == b'[' => {
                let embed = i > 0 && bytes[i - 1] == b'!';
                if let Some(end) = find_close(&bytes[i + 2..]) {
                    let inner = &content[i + 2..i + 2 + end];
                    if embed {
                        out.push_str(&content[i..i + 2 + end + 2]);
                    } else {
                        let (target, label) = match inner.split_once('|') {
                            Some((t, l)) => (t.trim(), l.trim()),
                            None => (inner.trim(), inner.trim()),
                        };
                        if target.is_empty() {
                            out.push_str(&content[i..i + 2 + end + 2]);
                        } else {
                            out.push('[');
                            out.push_str(if label.is_empty() { target } else { label });
                            out.push_str("](");
                            out.push_str(NOTE_SCHEME);
                            out.push_str(&encode_target(target));
                            out.push(')');
                        }
                    }
                    i += 2 + end + 2;
                } else {
                    out.push_str("[[");
                    i += 2;
                }
                line_start = false;
            }
            _ => {
                line_start = false;
                let len = utf8_len(bytes[i]);
                out.push_str(&content[i..i + len]);
                i += len;
            }
        }
    }

    out
}
