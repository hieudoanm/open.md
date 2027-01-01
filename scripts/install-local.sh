#!/usr/bin/env bash
# Install open-md from a local clone.
#
#   git clone https://github.com/hieudoanm/open.md
#   cd open-md && ./scripts/install-local.sh            # CLI (default)
#   ./scripts/install-local.sh --vscode                # VS Code extension
#   ./scripts/install-local.sh --zed                   # Zed extension
#   ./scripts/install-local.sh --jetbrains             # JetBrains plugin
#   ./scripts/install-local.sh --desktop-tauri         # Tauri desktop app
#   ./scripts/install-local.sh --desktop-rune          # native Rune app
#
# Requires a Rust toolchain (https://rustup.rs); editor modes also need
# pnpm, make, or a JDK respectively, and the Tauri desktop mode needs pnpm
# plus the Tauri CLI prerequisites. Override the CLI install prefix with
# PREFIX=/usr/local ./scripts/install-local.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VSCODE_DIR="$ROOT/packages/extensions/editors/vscode"
ZED_DIR="$ROOT/packages/extensions/editors/zed"
JETBRAINS_DIR="$ROOT/packages/extensions/editors/jetbrains"
TAURI_DIR="$ROOT/packages/apps/cross/tauri"
RUNE_DIR="$ROOT/packages/apps/cross/rune"

log() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
die() { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; exit 1; }

usage() {
  cat <<'EOF'
Usage: install-local.sh [--cli|--vscode|--zed|--jetbrains|--desktop-tauri|--desktop-rune] [DEST]

  --cli            Build open-md + open-md-mcp and install into $PREFIX/bin
                   (default; PREFIX defaults to ~/.local)
  --vscode         Build the VS Code extension and install
                   extension-vscode-open-md.vsix via the 'code' CLI
  --zed            Build the Zed extension (wasm32-wasip2) and point you at
                   the source dir (Install Dev Extension — open-md-* are
                   path dependencies)
  --jetbrains      Build the JetBrains plugin zip (./gradlew buildPlugin)
  --desktop-tauri  Build the Tauri desktop app (pnpm + cargo) and install
                   "open-md Notes.app" into /Applications, then launch it
  --desktop-rune   Build the native Rune app and install
                   "open-md Notes (Rune).app" into /Applications, then launch

DEST is the download directory for --vscode and --jetbrains
(default ~/Downloads); ignored for the other modes.
EOF
  exit "${1:-0}"
}

MODE=cli
DEST=""
for arg in "$@"; do
  case "$arg" in
    --cli)            MODE=cli ;;
    --vscode)         MODE=vscode ;;
    --zed)            MODE=zed ;;
    --jetbrains)      MODE=jetbrains ;;
    --desktop-tauri)  MODE=desktop-tauri ;;
    --desktop-rune)   MODE=desktop-rune ;;
    -h|--help)    usage 0 ;;
    --*)          die "Unknown flag: $arg" ;;
    *)            [ -z "$DEST" ] && DEST="$arg" || die "Unexpected argument: $arg" ;;
  esac
done

# --- CLI -------------------------------------------------------------------
install_cli() {
  local prefix="${PREFIX:-$HOME/.local}"
  local bin_dir="$prefix/bin"

  command -v cargo >/dev/null 2>&1 ||
    die "cargo not found. Install Rust first: https://rustup.rs"

  mkdir -p "$bin_dir"

  log "Building open-md (release)"
  cargo build --release --manifest-path "$ROOT/Cargo.toml" -p open-md-cli -p open-md-mcp

  for bin in open-md open-md-mcp; do
    local src="$ROOT/target/release/$bin"
    [ -x "$src" ] || die "expected binary $src not found"
    install -m 0755 "$src" "$bin_dir/$bin"
    log "installed $bin_dir/$bin"
  done

  case ":$PATH:" in
    *":$bin_dir:"*) ;;
    *) log "note: $bin_dir is not on your PATH — add: export PATH=\"$bin_dir:\$PATH\"" ;;
  esac

  log "done: $("$bin_dir/open-md" --version 2>/dev/null || echo open-md)"
}

# --- VS Code (.vsix) --------------------------------------------------------
install_vscode() {
  command -v pnpm >/dev/null 2>&1 || die "pnpm not found; install pnpm 12+"
  log "Building VS Code extension (wasm + vsix)"
  rm -rf "$VSCODE_DIR/dist" "$VSCODE_DIR/build"
  (cd "$VSCODE_DIR" && pnpm build:wasm && pnpm package)
  local vsix="$VSCODE_DIR/build/extension-vscode-open-md.vsix"
  [ -f "$vsix" ] || die "Expected $vsix after pnpm package"

  local dir="$DEST"
  [ -z "$dir" ] && dir="$HOME/Downloads"
  mkdir -p "$dir"

  if command -v code >/dev/null 2>&1; then
    log "Installing extension: code --install-extension $vsix"
    if code --install-extension "$vsix"; then
      log "Installed @open.md/open-md-vscode"
    else
      log "code --install-extension failed; copied $dir/extension-vscode-open-md.vsix"
      cp "$vsix" "$dir/extension-vscode-open-md.vsix"
    fi
  else
    cp "$vsix" "$dir/extension-vscode-open-md.vsix"
    log "Copied $dir/extension-vscode-open-md.vsix"
    cat <<EOF

Next steps (VS Code):
  The 'code' CLI was not found. Install the extension manually:
  1. Open VS Code → Extensions view (Cmd+Shift+X)
  2. Click "…" → "Install from VSIX…"
  3. Pick: $dir/extension-vscode-open-md.vsix
EOF
  fi
}

# --- Zed (source dir — open-md-* are path dependencies) ----------------------
install_zed() {
  command -v cargo >/dev/null 2>&1 || die "cargo not found; install Rust from https://rustup.rs"
  command -v make >/dev/null 2>&1 || die "make not found"
  rustup target list --installed | grep -q wasm32-wasip2 \
    || die "wasm32-wasip2 target missing; run: rustup target add wasm32-wasip2"
  log "Building Zed extension (wasm32-wasip2)"
  rm -rf "$ZED_DIR/target"
  (cd "$ZED_DIR" && make build)
  [ -f "$ZED_DIR/extension.toml" ] || die "Expected $ZED_DIR/extension.toml"
  cat <<EOF

Next steps (Zed):
  1. Open the command palette → "zed: install extension"
  2. Choose "Install Dev Extension"
  3. Select: $ZED_DIR
  The extension links open-md-markdown/open-md-site by path, so it must
  build from this checkout. Then use /toc, /lint, /render or /format in
  the assistant panel.
EOF
}

# --- JetBrains (plugin zip) ---------------------------------------------------
install_jetbrains() {
  command -v java >/dev/null 2>&1 || die "java not found; install JDK 21+"
  log "Building JetBrains plugin (./gradlew buildPlugin)"
  rm -rf "$JETBRAINS_DIR/build"
  (cd "$JETBRAINS_DIR" && ./gradlew buildPlugin --console=plain)
  local zip
  zip="$(find "$JETBRAINS_DIR/build/distributions" -name '*.zip' | head -1)"
  [ -f "$zip" ] || die "Expected a plugin zip under $JETBRAINS_DIR/build/distributions"

  local dir="$DEST"
  [ -z "$dir" ] && dir="$HOME/Downloads"
  mkdir -p "$dir"
  cp "$zip" "$dir/extension-jetbrains-open-md.zip"
  log "Copied $dir/extension-jetbrains-open-md.zip"
  cat <<EOF

Next steps (JetBrains):
  1. Open Settings → Plugins → ⚙ → "Install Plugin from Disk…"
  2. Pick: $dir/extension-jetbrains-open-md.zip
  The plugin shells out to the 'open-md' CLI — install it too
  (./scripts/install-local.sh) or set the path in Settings → Tools → open-md.
EOF
}

# --- Desktop: Tauri ---------------------------------------------------------
# Builds the Next.js static export + src-tauri shell via `pnpm tauri build`
# and installs the produced .app bundle. The two desktop apps coexist under
# distinct names: "open-md Notes" (Tauri) and "open-md Notes (Rune)".
install_desktop_tauri() {
  command -v pnpm >/dev/null 2>&1 || die "pnpm not found; install pnpm 12+"
  command -v cargo >/dev/null 2>&1 || die "cargo not found; install Rust from https://rustup.rs"

  log "Installing frontend dependencies (pnpm install)"
  (cd "$ROOT" && pnpm install)

  log "Building open-md Notes desktop app (Tauri) — this can take several minutes"
  (cd "$TAURI_DIR" && pnpm tauri build)

  local app
  app="$(find "$TAURI_DIR/src-tauri/target/release/bundle" -name '*.app' -type d | head -1)"
  [ -n "$app" ] && [ -d "$app" ] ||
    die "Tauri bundle not found under $TAURI_DIR/src-tauri/target/release/bundle"

  # Quit a running instance so the bundle can be replaced cleanly.
  osascript -e 'tell application "open-md Notes" to quit' 2>/dev/null || true
  pkill -f "@open.md/tauri" 2>/dev/null || true
  sleep 0.5

  local dest="/Applications"
  if [ ! -w "$dest" ]; then
    dest="$HOME/Applications"
    mkdir -p "$dest"
  fi
  rm -rf "$dest/open-md Notes.app"
  cp -R "$app" "$dest/open-md Notes.app"
  xattr -dr com.apple.quarantine "$dest/open-md Notes.app" 2>/dev/null || true
  open "$dest/open-md Notes.app"
  log "Installed and launched $dest/open-md Notes.app"
}

# --- Desktop: Rune ----------------------------------------------------------
# Delegates to the app's own installer (release build → .app bundle →
# /Applications → launch).
install_desktop_rune() {
  [ -f "$RUNE_DIR/scripts/install-local.sh" ] ||
    die "Rune installer not found: $RUNE_DIR/scripts/install-local.sh"
  bash "$RUNE_DIR/scripts/install-local.sh"
}

case "$MODE" in
  cli)            install_cli ;;
  vscode)         install_vscode ;;
  zed)            install_zed ;;
  jetbrains)      install_jetbrains ;;
  desktop-tauri)  install_desktop_tauri ;;
  desktop-rune)   install_desktop_rune ;;
esac
