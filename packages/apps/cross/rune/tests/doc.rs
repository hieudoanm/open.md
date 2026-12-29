use open_md_notes::doc::{self, Stats, stats};

#[test]
fn empty_document() {
    assert_eq!(
        stats(""),
        Stats {
            words: 0,
            chars: 0,
            lines: 0
        }
    );
}

#[test]
fn counts_words_chars_and_lines() {
    let s = stats("one two\nthree\n");
    assert_eq!(s.words, 3);
    assert_eq!(s.chars, 14);
    // Trailing newline still counts the final (empty) line.
    assert_eq!(s.lines, 3);
}

#[test]
fn unicode_counts_scalars_not_bytes() {
    let s = stats("héllo wörld");
    assert_eq!(s.words, 2);
    assert_eq!(s.chars, 11);
}

#[test]
fn seed_is_nonempty_markdown() {
    assert!(doc::SEED.contains("# "));
    assert!(stats(doc::SEED).words > 10);
}
