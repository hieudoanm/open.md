use open_md_notes::graph::{self, Graph};
use open_md_notes::vault::Note;

fn note(id: &str, content: &str) -> Note {
    Note {
        id: id.to_string(),
        title: open_md_notes::vault::title_from_id(id),
        content: content.to_string(),
    }
}

fn sample() -> Vec<Note> {
    vec![
        note("alpha", "links to [[Beta]] and [[Gamma]]"),
        note("beta", "back to [[Alpha]]"),
        note("gamma", "# Gamma\n\nnothing"),
        note("delta", "[[Missing Note]] and [[Alpha|the alpha]]"),
    ]
}

#[test]
fn build_creates_node_per_note() {
    let notes = sample();
    let g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    assert_eq!(g.nodes.len(), 4);
    assert!(g.nodes.iter().all(|n| n.placed));
}

#[test]
fn build_resolves_links_to_edges() {
    let notes = sample();
    let g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    // alpha→beta, alpha→gamma, beta→alpha (dup pair), delta→alpha.
    // Unordered dedup: {0,1}, {0,2}, {1,3}? delta is index 3 → alpha 0.
    assert_eq!(g.edges.len(), 3);
    assert!(g.connected(0, 1));
    assert!(g.connected(0, 2));
    assert!(g.connected(0, 3));
    // Unresolved [[Missing Note]] produces no edge.
    assert!(!g.edges.iter().any(|e| e.a == 3 && e.b == 3));
}

#[test]
fn degree_counts_neighbours() {
    let notes = sample();
    let g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    assert_eq!(g.nodes[0].degree, 3); // alpha: beta, gamma, delta
    assert_eq!(g.nodes[2].degree, 1); // gamma: alpha only
}

#[test]
fn layout_positions_are_finite_and_recentred() {
    let notes = sample();
    let mut g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    g.layout(800.0, 600.0);
    for node in &g.nodes {
        assert!(node.x.is_finite() && node.y.is_finite());
    }
    // Bounding-box centre ≈ canvas centre.
    let (mut min_x, mut min_y, mut max_x, mut max_y) = (
        f32::INFINITY,
        f32::INFINITY,
        f32::NEG_INFINITY,
        f32::NEG_INFINITY,
    );
    for n in &g.nodes {
        min_x = min_x.min(n.x);
        min_y = min_y.min(n.y);
        max_x = max_x.max(n.x);
        max_y = max_y.max(n.y);
    }
    assert!(((min_x + max_x) / 2.0 - 400.0).abs() < 1.0);
    assert!(((min_y + max_y) / 2.0 - 300.0).abs() < 1.0);
}

#[test]
fn linked_nodes_end_up_nearer_than_unlinked() {
    let notes = vec![
        note("a", "[[B]]"),
        note("b", "[[A]]"),
        note("c", "isolated"),
    ];
    let mut g = graph::build(&notes, &Graph::default(), 600.0, 600.0);
    g.layout(600.0, 600.0);
    let d_ab =
        ((g.nodes[0].x - g.nodes[1].x).powi(2) + (g.nodes[0].y - g.nodes[1].y).powi(2)).sqrt();
    let d_ac =
        ((g.nodes[0].x - g.nodes[2].x).powi(2) + (g.nodes[0].y - g.nodes[2].y).powi(2)).sqrt();
    assert!(
        d_ab < d_ac,
        "linked pair should sit closer: {d_ab} vs {d_ac}"
    );
}

#[test]
fn rebuild_preserves_positions_by_id() {
    let notes = sample();
    let mut g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    g.layout(800.0, 600.0);
    let before = (g.nodes[0].x, g.nodes[0].y);

    // Same notes → no unplaced nodes → no re-layout → positions identical.
    let g_same = graph::build(&notes, &g, 800.0, 600.0);
    assert_eq!((g_same.nodes[0].x, g_same.nodes[0].y), before);

    // Adding a note re-settles (new node needs placement) but pinned nodes
    // stay put and the rebuild still keys positions by id.
    g.nodes[1].pinned = true;
    let pinned_pos = (g.nodes[1].x, g.nodes[1].y);
    let mut notes2 = notes.clone();
    notes2.push(note("epsilon", "[[Alpha]]"));
    let g2 = graph::build(&notes2, &g, 800.0, 600.0);
    assert_eq!(g2.nodes.len(), 5);
    assert_eq!((g2.nodes[1].x, g2.nodes[1].y), pinned_pos);
    assert!(g2.nodes[4].placed);
    assert!(g2.connected(0, 4)); // epsilon → alpha edge resolved
}

#[test]
fn node_at_finds_nearest_within_reach() {
    let notes = sample();
    let mut g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    g.layout(800.0, 600.0);
    let n = &g.nodes[0];
    assert_eq!(g.node_at(n.x, n.y, 4.0), Some(0));
    assert_eq!(g.node_at(n.x + 5000.0, n.y, 4.0), None);
}

#[test]
fn empty_and_single_node_graphs() {
    let g = graph::build(&[], &Graph::default(), 800.0, 600.0);
    assert!(g.nodes.is_empty() && g.edges.is_empty());

    let notes = vec![note("solo", "no links")];
    let mut g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    g.layout(800.0, 600.0);
    assert_eq!((g.nodes[0].x, g.nodes[0].y), (400.0, 300.0));
}

#[test]
fn local_mask_shows_current_and_neighbours() {
    let notes = sample();
    let g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    // alpha (0) connects to beta(1), gamma(2), delta(3) — all visible.
    assert_eq!(g.local_mask(Some(0)), vec![true, true, true, true]);
    // gamma (2) only connects to alpha.
    assert_eq!(g.local_mask(Some(2)), vec![true, false, true, false]);
    // Nothing open → empty mask.
    assert_eq!(g.local_mask(None), vec![false, false, false, false]);
}

#[test]
fn node_at_if_skips_filtered_nodes() {
    let notes = sample();
    let mut g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    g.layout(800.0, 600.0);
    // Force two nodes to the same spot: unfiltered finds either, filtered
    // finds only the kept one.
    let (x, y) = (g.nodes[0].x, g.nodes[0].y);
    g.nodes[1].x = x;
    g.nodes[1].y = y;
    assert!(g.node_at(x, y, 4.0).is_some());
    assert_eq!(g.node_at_if(x, y, 4.0, |i| i == 1), Some(1));
    assert_eq!(g.node_at_if(x, y, 4.0, |i| i == 2), None);
}

#[test]
fn self_links_and_duplicates_collapse() {
    let notes = vec![
        note("selfish", "[[Selfish]] [[Selfish]]"),
        note("other", "[[Selfish]]"),
    ];
    let g = graph::build(&notes, &Graph::default(), 800.0, 600.0);
    assert_eq!(g.edges.len(), 1);
    assert!(g.connected(0, 1));
}
