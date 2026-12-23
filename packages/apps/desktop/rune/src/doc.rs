//! Seed document and document statistics.

/// First-launch document — exercises the Markdown features the preview
/// renders: headings, lists, tasks, code, quotes, tables, links.
pub const SEED: &str = "# Welcome to open-md Notes\n\nA tiny Markdown editor with a live preview.\nEverything you type on the left renders on the right.\n\n## Try it\n\n- **Bold**, *italic*, `code`, and ~~strikethrough~~\n- [A link](https://github.com/hieudoanm/open.md)\n- > a quote block\n\n```rust\nfn main() {\n    println!(\"syntax highlighted\");\n}\n```\n\n| Feature | Status |\n| ------- | ------ |\n| Editor  | works  |\n| Preview | works  |\n\n- [x] type on the left\n- [ ] watch it render\n";

/// Cheap document statistics for the status bar.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Stats {
    pub words: usize,
    pub chars: usize,
    pub lines: usize,
}

/// Counts whitespace-separated words, Unicode scalar values, and lines. An
/// empty document reports zero lines; otherwise lines = newline count + 1 so a
/// trailing newline still shows the caret's final line.
pub fn stats(text: &str) -> Stats {
    Stats {
        words: text.split_whitespace().count(),
        chars: text.chars().count(),
        lines: if text.is_empty() {
            0
        } else {
            text.bytes().filter(|&b| b == b'\n').count() + 1
        },
    }
}
