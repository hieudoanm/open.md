//! The screen: vault sidebar, Markdown editor pane, live preview pane.

use rune::{Color, Drag, El, LineCap, ScrollSpec, Shape, canvas, col, el, row, text};
use rune_kit::shell::{SidebarRow, SidebarSection};
use rune_kit::{Button, ButtonVariant, CodeEditor, ControlSize, Dialog, Kit, Markdown, TextInput};

use crate::graph;
use crate::state::{GraphScope, Pane, State};
use crate::theme;

/// Small pane/sidebar heading.
fn pane_label(label: &'static str, k: &Kit) -> El {
    text(label).font(k.ty.small_medium).color(k.c.text_muted)
}

fn top_bar(s: &State, k: &Kit) -> El {
    let current_title = s
        .current
        .and_then(|i| s.notes.get(i))
        .map(|n| n.title.clone())
        .unwrap_or_default();
    row()
        .w_full()
        .items_center()
        .gap(8.0)
        .child(
            Button::new(if s.sidebar_open { "‹" } else { "›" })
                .variant(ButtonVariant::Ghost)
                .control_size(ControlSize::Small)
                .on_press(|s: &mut State| s.toggle_sidebar())
                .build(k)
                .key("sidebar-toggle"),
        )
        .child(
            col()
                .gap(1.0)
                .child(text("OpenMD").font(k.ty.body_medium).color(k.c.text_base))
                .child(
                    text(if current_title.is_empty() {
                        "Markdown editor with live preview".to_string()
                    } else {
                        current_title
                    })
                    .font(k.ty.caption())
                    .color(k.c.text_muted),
                ),
        )
        .child(el().grow(1.0))
        .child(
            Button::new(s.theme.label())
                .variant(ButtonVariant::Ghost)
                .control_size(ControlSize::Small)
                .on_press(|s: &mut State| s.theme = s.theme.cycle())
                .build(k),
        )
        .child(
            text(format!("{} notes", s.notes.len()))
                .font(k.ty.caption())
                .color(k.c.text_faint),
        )
}

fn note_row(s: &State, i: usize, k: &Kit) -> El {
    let note = &s.notes[i];
    let key = format!("note-{}", note.id);
    let mut row = SidebarRow::new(note.title.clone())
        .selected(s.current == Some(i))
        .on_select(move |s: &mut State, _| s.open_note(i))
        .on_close(move |s: &mut State, _| s.request_delete(i))
        .on_double_click(move |s: &mut State, _| s.begin_rename(i));
    if s.rename_index == Some(i) {
        row = row.renaming(
            &s.rename_edit,
            |s: &mut State| &mut s.rename_edit,
            |s: &mut State, _| s.commit_rename(),
            |s: &mut State, _| s.cancel_rename(),
        );
    }
    row.build(k).key(key)
}

fn backlink_row(s: &State, i: usize, k: &Kit) -> El {
    let title = s.notes[i].title.clone();
    let key = format!("backlink-{}", s.notes[i].id);
    SidebarRow::new(title)
        .on_select(move |s: &mut State, _| s.open_note(i))
        .build(k)
        .key(key)
}

fn sidebar(s: &State, k: &Kit) -> El {
    let new_button = Button::new("New note")
        .variant(ButtonVariant::Ghost)
        .control_size(ControlSize::Small)
        .on_press(|s: &mut State| s.new_note())
        .build(k)
        .key("new-note");

    let filter = TextInput::new(&s.filter)
        .placeholder("Filter notes")
        .clear_button()
        .width(None)
        .on_edit(|s: &mut State| &mut s.filter)
        .build(k);

    let filtered = s.filtered_notes();
    let mut sections = Vec::new();
    if !s.notes.is_empty() {
        let rows: Vec<El> = filtered.iter().map(|&i| note_row(s, i, k)).collect();
        let mut section = SidebarSection::new("Notes").count(rows.len()).rows(rows);
        if filtered.is_empty() {
            section = section.row(
                text("No matching notes")
                    .font(k.ty.caption())
                    .color(k.c.text_faint)
                    .px(8.0),
            );
        }
        sections.push(section.build(k));
    }
    if !s.backlinks.is_empty() {
        let rows: Vec<El> = s.backlinks.iter().map(|&i| backlink_row(s, i, k)).collect();
        sections.push(SidebarSection::new("Backlinks").rows(rows).build(k));
    }
    if let Some(error) = &s.vault_error {
        sections.push(
            text(format!("vault error: {error}"))
                .font(k.ty.caption())
                .color(k.c.danger.fg)
                .px(8.0),
        );
    }
    if s.notes.is_empty() && s.vault_error.is_none() {
        sections.push(
            text("No notes yet — create one above.")
                .font(k.ty.caption())
                .color(k.c.text_faint)
                .px(8.0),
        );
    }

    col()
        .w(230.0)
        .h_full()
        .min_h(0.0)
        .gap(8.0)
        .child(
            row()
                .w_full()
                .items_center()
                .child(pane_label("VAULT", k))
                .child(el().grow(1.0))
                .child(new_button),
        )
        .child(filter)
        .child(
            el().grow(1.0)
                .min_h(0.0)
                .w_full()
                .scroll(ScrollSpec::default())
                .gap(10.0)
                .children(sections),
        )
        .child(
            text(s.vault_dir.display().to_string())
                .font(k.ty.caption())
                .color(k.c.text_faint)
                .w_full()
                .min_w(0.0),
        )
}

fn editor_pane(s: &State, k: &Kit) -> El {
    let editor = CodeEditor::new(&s.doc)
        .label("Markdown source")
        .language("markdown")
        .wrap(true)
        .placeholder("No note selected")
        .on_edit(|s: &mut State| &mut s.doc)
        .on_change(|s: &mut State, tx| s.note_edited(tx))
        .width(None)
        .height(s.editor_h)
        .build(k);

    col()
        .grow(1.0)
        .flex_basis(0.0)
        .min_w(0.0)
        .h_full()
        .fill(k.c.layer_01)
        .border(1.0, k.c.border_muted)
        .radius(10.0)
        .px(12.0)
        .pt(10.0)
        .pb(12.0)
        .gap(8.0)
        .child(
            row()
                .w_full()
                .items_center()
                .child(pane_label("EDITOR", k))
                .child(el().grow(1.0))
                .child(
                    text(if s.dirty { "saving…" } else { "saved" })
                        .font(k.ty.small)
                        .color(k.c.text_faint),
                ),
        )
        .child(
            // The measured box is exactly the space left for the editor; its
            // height feeds CodeEditor::height so long documents scroll inside
            // the pane instead of overflowing the window.
            el().grow(1.0)
                .min_h(0.0)
                .w_full()
                .on_layout(|s: &mut State, rect: [f32; 4]| s.set_editor_height(rect[3]))
                .child(editor),
        )
}

/// Preview/Graph mode switch shown in the right pane's header.
fn pane_switch(s: &State, k: &Kit) -> El {
    let button = |label: &'static str, pane: Pane| {
        Button::new(label)
            .variant(if s.pane == pane {
                ButtonVariant::Neutral
            } else {
                ButtonVariant::Ghost
            })
            .control_size(ControlSize::Small)
            .on_press(move |s: &mut State| s.set_pane(pane))
            .build(k)
            .key(format!("pane-{label}"))
    };
    row()
        .items_center()
        .gap(4.0)
        .child(button("Preview", Pane::Preview))
        .child(button("Graph", Pane::Graph))
}

fn preview_pane(s: &State, k: &Kit) -> El {
    let preview = Markdown::borrowed()
        .selectable(true)
        .on_link_tx(|s: &mut State, url: &str, tx| s.handle_link(url, tx))
        .build_str(k, &s.preview_src)
        .key("preview");

    col()
        .grow(1.0)
        .flex_basis(0.0)
        .min_w(0.0)
        .h_full()
        .fill(k.c.layer_01)
        .border(1.0, k.c.border_muted)
        .radius(10.0)
        .px(16.0)
        .pt(10.0)
        .pb(16.0)
        .gap(8.0)
        .child(
            row()
                .w_full()
                .items_center()
                .child(pane_label("PREVIEW", k))
                .child(el().grow(1.0))
                .child(pane_switch(s, k)),
        )
        .child(
            el().grow(1.0)
                .min_h(0.0)
                .w_full()
                .scroll(ScrollSpec::default())
                .child(preview),
        )
}

fn circle(shape: Shape, cx: f32, cy: f32, r: f32, color: Color) -> Shape {
    let points: Vec<[f32; 2]> = (0..24)
        .map(|i| {
            let angle = i as f32 / 24.0 * std::f32::consts::TAU;
            [cx + r * angle.cos(), cy + r * angle.sin()]
        })
        .collect();
    shape.fill(points, color)
}

fn scope_button(label: &'static str, scope: GraphScope, s: &State, k: &Kit) -> El {
    Button::new(label)
        .variant(if s.graph_scope == scope {
            ButtonVariant::Neutral
        } else {
            ButtonVariant::Ghost
        })
        .control_size(ControlSize::Small)
        .on_press(move |s: &mut State| s.set_graph_scope(scope))
        .build(k)
        .key(format!("graph-scope-{label}"))
}

/// The link graph: notes as circles (sized by degree), `[[wikilinks]]` as
/// edges. Global shows the whole vault; Local shows the open note and its
/// neighbours. Drag a node to pin it, drag empty space to pan, scroll to
/// zoom, click a node to open its note.
fn graph_pane(s: &State, k: &Kit) -> El {
    let (w, h) = (s.graph_size[0].max(1.0), s.graph_size[1].max(1.0));
    let mask = s.graph_mask();
    let visible = |i: usize| mask.get(i).copied().unwrap_or(false);

    let mut shape = Shape::new();
    let hover = s.graph_hover;
    let current = s.current;
    let lit = |i: usize| Some(i) == hover || Some(i) == current;

    // Edges first so nodes paint on top; both ends must be visible.
    for edge in &s.graph.edges {
        let (a, b) = (edge.a, edge.b);
        if !visible(a) || !visible(b) {
            continue;
        }
        let (ax, ay) = s.graph_to_screen(s.graph.nodes[a].x, s.graph.nodes[a].y);
        let (bx, by) = s.graph_to_screen(s.graph.nodes[b].x, s.graph.nodes[b].y);
        let hot = lit(a) || lit(b);
        let color = if hot {
            theme::with_alpha(k.c.text_accent, 0.6)
        } else {
            theme::with_alpha(k.c.text_faint, 0.35)
        };
        shape = shape.line(
            [ax, ay],
            [bx, by],
            if hot { 1.4 } else { 1.0 },
            LineCap::Round,
            color,
        );
    }

    // Nodes: a soft halo, then the fill — accent for the open note,
    // accent-tinted on hover, muted otherwise.
    for (i, node) in s.graph.nodes.iter().enumerate() {
        if !visible(i) {
            continue;
        }
        let (sx, sy) = s.graph_to_screen(node.x, node.y);
        let r = graph::radius(node.degree) * s.graph_zoom;
        let fill = if current == Some(i) {
            k.c.bg_accent
        } else if hover == Some(i) {
            theme::with_alpha(k.c.bg_accent, 0.65)
        } else {
            k.c.layer_03
        };
        shape = circle(shape, sx, sy, r + 3.0, theme::with_alpha(fill, 0.18));
        shape = circle(shape, sx, sy, r, fill);
    }

    let mut labels = Vec::with_capacity(s.graph.nodes.len());
    for (i, node) in s.graph.nodes.iter().enumerate() {
        if !visible(i) {
            continue;
        }
        let (sx, sy) = s.graph_to_screen(node.x, node.y);
        let r = graph::radius(node.degree) * s.graph_zoom;
        let color = if current == Some(i) || hover == Some(i) {
            k.c.text_base
        } else {
            k.c.text_muted
        };
        labels.push(
            text(s.notes[i].title.clone())
                .absolute(sx + r + 4.0, sy - 6.0)
                .font(k.ty.caption())
                .color(color)
                .key(format!("gnode-{}", s.notes[i].id)),
        );
    }

    let mut body = el()
        .grow(1.0)
        .min_h(0.0)
        .w_full()
        .clip_rounded(8.0)
        .on_layout(|s: &mut State, rect: [f32; 4]| s.set_graph_size(rect[2], rect[3]))
        .on_drag(|s: &mut State, d: &mut Drag, _tx| s.graph_pointer(d))
        .on_pointer_move_local(|s: &mut State, event, _tx| s.graph_hover_at(&event))
        .on_wheel(|s: &mut State, event, _tx| {
            s.graph_wheel(&event);
            true
        });
    let visible_count = mask.iter().filter(|&&v| v).count();
    let visible_edges = s
        .graph
        .edges
        .iter()
        .filter(|e| visible(e.a) && visible(e.b))
        .count();
    let empty_message = match s.graph_scope {
        GraphScope::Global => "No notes in the vault",
        GraphScope::Local => "Open a note to see its local graph",
    };
    if visible_count == 0 {
        body = body.child(
            el().absolute(0.0, 0.0)
                .size(w, h)
                .center()
                .child(text(empty_message).font(k.ty.body).color(k.c.text_faint)),
        );
    } else {
        body = body
            .child(canvas(shape.view_box(w, h)).w_full().h_full().key("graph"))
            .children(labels);
    }

    col()
        .grow(1.0)
        .flex_basis(0.0)
        .min_w(0.0)
        .h_full()
        .fill(k.c.layer_01)
        .border(1.0, k.c.border_muted)
        .radius(10.0)
        .px(12.0)
        .pt(10.0)
        .pb(12.0)
        .gap(8.0)
        .child(
            row()
                .w_full()
                .items_center()
                .child(pane_label("GRAPH", k))
                .child(el().grow(1.0))
                .child(scope_button("Global", GraphScope::Global, s, k))
                .child(scope_button("Local", GraphScope::Local, s, k))
                .child(el().w(6.0))
                .child(
                    text(format!("{} notes · {} links", visible_count, visible_edges))
                        .font(k.ty.caption())
                        .color(k.c.text_faint),
                )
                .child(el().w(6.0))
                .child(pane_switch(s, k))
                .child(el().w(6.0))
                .child(
                    Button::new("Re-layout")
                        .variant(ButtonVariant::Ghost)
                        .control_size(ControlSize::Small)
                        .on_press(|s: &mut State| s.relayout_graph())
                        .build(k)
                        .key("graph-relayout"),
                ),
        )
        .child(body)
}

fn right_pane(s: &State, k: &Kit) -> El {
    match s.pane {
        Pane::Preview => preview_pane(s, k),
        Pane::Graph => graph_pane(s, k),
    }
}

fn status_line(s: &State, k: &Kit) -> El {
    let mut bar = row().w_full().items_center().child(
        text(format!(
            "{} words · {} characters · {} lines",
            s.stats.words, s.stats.chars, s.stats.lines
        ))
        .font(k.ty.caption())
        .color(k.c.text_faint),
    );
    if let Some((message, _)) = &s.notice {
        bar = bar.child(el().grow(1.0)).child(
            text(message.clone())
                .font(k.ty.caption())
                .color(k.c.text_accent),
        );
    }
    bar
}

fn delete_dialog(s: &State, k: &Kit, layer: &mut Vec<El>) {
    let title = s
        .delete_index
        .and_then(|i| s.notes.get(i))
        .map(|n| n.title.clone())
        .unwrap_or_default();
    let footer = row()
        .w_full()
        .justify_end()
        .gap(8.0)
        .child(
            Button::new("Cancel")
                .variant(ButtonVariant::Ghost)
                .control_size(ControlSize::Small)
                .on_press(|s: &mut State| s.cancel_delete())
                .build(k)
                .key("delete-cancel"),
        )
        .child(
            Button::new("Delete")
                .variant(ButtonVariant::Danger)
                .control_size(ControlSize::Small)
                .on_press(|s: &mut State| s.confirm_delete())
                .build(k)
                .key("delete-confirm"),
        );
    Dialog::new("delete-note", "Delete note")
        .open(s.delete_index.is_some())
        .width(400.0)
        .fit()
        .description(format!(
            "Delete \"{title}\"? This removes the file from the vault."
        ))
        .on_close(|s: &mut State| s.cancel_delete())
        .footer(footer)
        .build(k, layer);
}

pub fn view(s: &State, k: &Kit) -> El {
    let mut layer = Vec::new();
    delete_dialog(s, k, &mut layer);
    rune_kit::root(
        col()
            .w_full()
            .h_full()
            .fill(k.c.page)
            .px(20.0)
            .py(16.0)
            .gap(12.0)
            // Clears the macOS traffic lights; harmless on other platforms.
            .child(el().h(14.0))
            .child(top_bar(s, k))
            .child({
                let mut panes = row().w_full().grow(1.0).min_h(0.0).gap(14.0);
                if s.sidebar_open {
                    panes = panes
                        .child(sidebar(s, k))
                        .child(el().w(1.0).h_full().fill(k.c.border_muted));
                }
                panes
                    .child(editor_pane(s, k))
                    .child(el().w(1.0).h_full().fill(k.c.border_muted))
                    .child(right_pane(s, k))
            })
            .child(status_line(s, k)),
        layer,
    )
}
