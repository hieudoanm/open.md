#!/usr/bin/env bash
# Build open-md-notes and install the .app into /Applications (or
# ~/Applications), then launch it — the bundled app is what shows the real
# dock icon.
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
"$APP_DIR/scripts/package-app.sh"

# Quit a running instance (debug or bundled) so the bundle can be replaced
# cleanly and the new build is what launches.
osascript -e 'tell application "open-md Notes (Rune)" to quit' 2>/dev/null || true
pkill -f "open-md-notes" 2>/dev/null || true
sleep 0.5

DEST="/Applications"
if [ ! -w "$DEST" ]; then
  DEST="$HOME/Applications"
  mkdir -p "$DEST"
fi
rm -rf "$DEST/open-md Notes (Rune).app"
cp -R "$APP_DIR/target/dist/open-md Notes (Rune).app" "$DEST/open-md Notes (Rune).app"
xattr -dr com.apple.quarantine "$DEST/open-md Notes (Rune).app" 2>/dev/null || true
open "$DEST/open-md Notes (Rune).app"
echo "Installed and launched $DEST/open-md Notes (Rune).app"
