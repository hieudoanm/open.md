use open_md_notes::{state::State, theme, view};
use rune::{App, AppSpec, Cx, El};

fn view_fn(s: &State, cx: &mut Cx<State>) -> El {
    let dark = cx.system_dark();
    let kit = theme::linear_kit(dark);
    view::view(s, &kit)
}

fn poll(s: &mut State, _: f64, _tx: &mut rune::Tx) -> bool {
    s.poll()
}

fn main() {
    let spec = AppSpec {
        poll: Some(poll),
        // Sidebar + editor + preview need ~860pt; below that the panes get
        // unusable.
        min_size: Some((860.0, 480.0)),
        ..AppSpec::without_init("open-md Notes (Rune)", (1200.0, 760.0), view_fn)
    };
    App::new(spec).init(State::new).run();
}
