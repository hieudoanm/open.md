#!/usr/bin/env python3
"""End-to-end capture for OpenMD (Rune).

Runs the debug binary headlessly — Rune's ``--snap`` renders the view tree
offscreen to PNG at a virtual timestamp, so no window, no Screen Recording
permission, and no real display are needed. The fixture vault in
e2e/fixtures/vault provides mock notes only (OPEN_MD_VAULT_DIR); theme is
forced with RUNE_THEME=light|dark and OPEN_MD_PANE=graph deep-links the
right pane (see src/state.rs).

    python3 e2e/capture.py            # uses target/debug/open-md-notes
    python3 e2e/capture.py --release  # uses target/release (needs `tooling`)

Output: e2e/screenshots/{light,dark}/NN-name.png
"""

import argparse
import os
import subprocess
import sys
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
E2E_DIR = Path(__file__).resolve().parent
SHOTS = E2E_DIR / "screenshots"
VAULT = E2E_DIR / "fixtures" / "vault"

# (shot name, extra app args, extra env)
SCENARIOS = [
    ("01-editor", [], {}),
    ("02-graph", [], {"OPEN_MD_PANE": "graph"}),
]

# AppSpec window size (main.rs) and snap scale.
SIZE = "1200x760"
SCALE = "2"
AT = "2"  # virtual seconds — plenty for local vault load


def run_scenario(binary: Path, theme: str, name: str, app_args: list[str], extra_env: dict) -> bool:
    env = dict(os.environ)
    env["RUNE_THEME"] = theme
    env["OPEN_MD_VAULT_DIR"] = str(VAULT)
    env.update(extra_env)
    out = SHOTS / theme / f"{name}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        str(binary),
        "--snap", str(out),
        "--at", AT,
        "--size", SIZE,
        "--scale", SCALE,
        *app_args,
    ]
    proc = subprocess.run(cmd, env=env, capture_output=True, text=True, timeout=120)
    if proc.returncode != 0 or not out.exists():
        print(f"FAIL {theme}/{name}: rc={proc.returncode}\n{proc.stderr[-800:]}")
        return False
    print(f"shot {out}")
    return True


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--release", action="store_true", help="use target/release binary")
    ap.add_argument("--theme", choices=["light", "dark", "both"], default="both")
    ap.add_argument("--scenario", help="run scenarios whose name starts with this")
    args = ap.parse_args()

    profile = "release" if args.release else "debug"
    binary = APP_DIR / "target" / profile / "open-md-notes"
    if not binary.exists():
        sys.exit(f"error: no binary at {binary}; run `cargo build`{' --release' if args.release else ''} first")

    themes = ["light", "dark"] if args.theme == "both" else [args.theme]
    results = []
    for theme in themes:
        for name, app_args, extra_env in SCENARIOS:
            if args.scenario and not name.startswith(args.scenario):
                continue
            results.append(run_scenario(binary, theme, name, app_args, extra_env))

    ok = all(results)
    print(f"\n{'PASS' if ok else 'FAIL'}: {sum(results)}/{len(results)} scenarios")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
