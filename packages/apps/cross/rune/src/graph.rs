//! Link graph for the vault: one node per note, one edge per resolved
//! `[[wikilink]]` pair. Pure layout math — no rune types — so it stays
//! unit-testable; `view.rs` draws it and `state.rs` owns the instance.

use std::collections::HashSet;
use std::f32::consts::TAU;

use crate::vault::Note;
use crate::wiki;

/// One note in the graph. Node index == index into the `notes` slice the
/// graph was built from.
#[derive(Debug, Clone)]
pub struct GraphNode {
    /// Note id (`my-note`) — used to carry positions across rebuilds.
    pub id: String,
    /// World-space position in canvas points (before pan/zoom).
    pub x: f32,
    pub y: f32,
    /// Set once the node has a position (from a previous layout or init).
    pub placed: bool,
    /// Dragged into place — the layout leaves it alone.
    pub pinned: bool,
    /// Number of distinct neighbours (in + out links).
    pub degree: usize,
}

/// An undirected edge between two node indices.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GraphEdge {
    pub a: usize,
    pub b: usize,
}

#[derive(Debug, Clone, Default)]
pub struct Graph {
    pub nodes: Vec<GraphNode>,
    pub edges: Vec<GraphEdge>,
}

/// Node radius in world points for a given degree.
pub fn radius(degree: usize) -> f32 {
    (5.5 + degree as f32 * 1.6).clamp(5.5, 15.0)
}

/// Builds the graph from `notes`, carrying positions/pins over from `prev`
/// by note id. `w`/`h` is the canvas size used to seed unpositioned nodes.
pub fn build(notes: &[Note], prev: &Graph, w: f32, h: f32) -> Graph {
    let index_of: std::collections::HashMap<&str, usize> = notes
        .iter()
        .enumerate()
        .map(|(i, n)| (n.id.as_str(), i))
        .collect();

    let mut nodes = Vec::with_capacity(notes.len());
    for (i, note) in notes.iter().enumerate() {
        let old = prev.nodes.iter().find(|n| n.id == note.id);
        let (x, y, placed, pinned) = old
            .map(|n| (n.x, n.y, n.placed, n.pinned))
            .unwrap_or((0.0, 0.0, false, false));
        nodes.push(GraphNode {
            id: note.id.clone(),
            x,
            y,
            placed,
            pinned,
            degree: 0,
        });
        let _ = i;
    }

    // Edges: resolved wikilink targets only, deduplicated as unordered pairs.
    let mut seen = HashSet::new();
    let mut edges = Vec::new();
    for (i, note) in notes.iter().enumerate() {
        for target in wiki::extract_targets(&note.content) {
            let id = wiki::title_to_id(wiki::note_target(&target));
            let Some(&j) = index_of.get(id.as_str()) else {
                continue;
            };
            if i == j {
                continue;
            }
            let (a, b) = if i < j { (i, j) } else { (j, i) };
            if seen.insert((a, b)) {
                edges.push(GraphEdge { a, b });
            }
        }
    }

    // Degree = number of distinct neighbours.
    for edge in &edges {
        nodes[edge.a].degree += 1;
        nodes[edge.b].degree += 1;
    }

    let mut graph = Graph { nodes, edges };
    if graph.nodes.iter().any(|n| !n.placed) {
        graph.layout(w.max(64.0), h.max(64.0));
    }
    graph
}

impl Graph {
    /// Whether two node indices share an edge.
    pub fn connected(&self, a: usize, b: usize) -> bool {
        self.edges
            .iter()
            .any(|e| (e.a == a && e.b == b) || (e.a == b && e.b == a))
    }

    /// Nearest node to world point `(x, y)` within its radius plus `slop`.
    pub fn node_at(&self, x: f32, y: f32, slop: f32) -> Option<usize> {
        self.node_at_if(x, y, slop, |_| true)
    }

    /// Like [`Graph::node_at`] but skips nodes `keep` rejects — the local
    /// graph hides non-neighbours, and they must not be clickable either.
    pub fn node_at_if(
        &self,
        x: f32,
        y: f32,
        slop: f32,
        keep: impl Fn(usize) -> bool,
    ) -> Option<usize> {
        let mut best: Option<(usize, f32)> = None;
        for (i, node) in self.nodes.iter().enumerate() {
            if !keep(i) {
                continue;
            }
            let d = ((node.x - x).powi(2) + (node.y - y).powi(2)).sqrt();
            let reach = radius(node.degree) + slop;
            if d <= reach && best.is_none_or(|(_, bd)| d < bd) {
                best = Some((i, d));
            }
        }
        best.map(|(i, _)| i)
    }

    /// Local-graph mask: `true` for the current note and its direct
    /// neighbours. All-false when nothing is open.
    pub fn local_mask(&self, current: Option<usize>) -> Vec<bool> {
        let mut mask = vec![false; self.nodes.len()];
        if let Some(c) = current {
            if let Some(slot) = mask.get_mut(c) {
                *slot = true;
            }
            for edge in &self.edges {
                if edge.a == c {
                    mask[edge.b] = true;
                }
                if edge.b == c {
                    mask[edge.a] = true;
                }
            }
        }
        mask
    }

    /// Force-directed settle (Fruchterman–Reingold flavour): pairwise
    /// repulsion, edge springs, weak gravity to centre, linear cooling.
    /// Deterministic — unpositioned nodes seed on a circle.
    pub fn layout(&mut self, w: f32, h: f32) {
        let n = self.nodes.len();
        if n == 0 {
            return;
        }
        if n == 1 {
            if !self.nodes[0].pinned {
                self.nodes[0].x = w / 2.0;
                self.nodes[0].y = h / 2.0;
            }
            self.nodes[0].placed = true;
            return;
        }

        // Seed unpositioned nodes on a circle so the first iteration isn't
        // a singularity.
        let seed_r = (w.min(h) * 0.35).max(80.0);
        let mut unplaced = 0usize;
        for (i, node) in self.nodes.iter_mut().enumerate() {
            if !node.placed {
                let angle = i as f32 / n as f32 * TAU;
                node.x = w / 2.0 + seed_r * angle.cos();
                node.y = h / 2.0 + seed_r * angle.sin();
                node.placed = true;
                unplaced += 1;
            }
        }
        let _ = unplaced;

        let k = ((w * h) / n as f32).sqrt().clamp(50.0, 160.0);
        let iters = (240 + n * 4).min(800) as f32;
        let mut temp = (w.min(h) * 0.15).max(20.0);
        let cooling = temp / iters;
        let cx = w / 2.0;
        let cy = h / 2.0;

        let mut dx = vec![0.0f32; n];
        let mut dy = vec![0.0f32; n];

        for _ in 0..iters as usize {
            dx.fill(0.0);
            dy.fill(0.0);

            // Repulsion between every pair.
            for i in 0..n {
                for j in (i + 1)..n {
                    let ddx = self.nodes[i].x - self.nodes[j].x;
                    let ddy = self.nodes[i].y - self.nodes[j].y;
                    let d = (ddx * ddx + ddy * ddy).sqrt().max(0.01);
                    let f = k * k / d;
                    let fx = ddx / d * f;
                    let fy = ddy / d * f;
                    dx[i] += fx;
                    dy[i] += fy;
                    dx[j] -= fx;
                    dy[j] -= fy;
                }
            }

            // Springs along edges.
            for edge in &self.edges {
                let (a, b) = (edge.a, edge.b);
                let ddx = self.nodes[b].x - self.nodes[a].x;
                let ddy = self.nodes[b].y - self.nodes[a].y;
                let d = (ddx * ddx + ddy * ddy).sqrt().max(0.01);
                let f = d * d / k;
                let fx = ddx / d * f;
                let fy = ddy / d * f;
                dx[a] += fx;
                dy[a] += fy;
                dx[b] -= fx;
                dy[b] -= fy;
            }

            // Weak gravity towards the centre keeps stray nodes in view.
            for i in 0..n {
                dx[i] += (cx - self.nodes[i].x) * 0.02;
                dy[i] += (cy - self.nodes[i].y) * 0.02;
            }

            for i in 0..n {
                if self.nodes[i].pinned {
                    continue;
                }
                let len = (dx[i] * dx[i] + dy[i] * dy[i]).sqrt();
                if len > 0.01 {
                    let step = temp.min(len);
                    self.nodes[i].x += dx[i] / len * step;
                    self.nodes[i].y += dy[i] / len * step;
                }
            }

            temp = (temp - cooling).max(0.0);
        }

        self.recentre(w, h);
    }

    /// Translates unpinned nodes so their bounding-box centre sits at
    /// `(w/2, h/2)`. Pinned (user-placed) nodes never move.
    pub fn recentre(&mut self, w: f32, h: f32) {
        let (mut min_x, mut min_y, mut max_x, mut max_y) = (
            f32::INFINITY,
            f32::INFINITY,
            f32::NEG_INFINITY,
            f32::NEG_INFINITY,
        );
        let mut movable = 0usize;
        for node in self.nodes.iter().filter(|n| !n.pinned) {
            min_x = min_x.min(node.x);
            min_y = min_y.min(node.y);
            max_x = max_x.max(node.x);
            max_y = max_y.max(node.y);
            movable += 1;
        }
        if movable == 0 {
            return;
        }
        let dx = w / 2.0 - (min_x + max_x) / 2.0;
        let dy = h / 2.0 - (min_y + max_y) / 2.0;
        if dx != 0.0 || dy != 0.0 {
            for node in self.nodes.iter_mut().filter(|n| !n.pinned) {
                node.x += dx;
                node.y += dy;
            }
        }
    }
}
