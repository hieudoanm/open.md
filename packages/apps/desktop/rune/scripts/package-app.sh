#!/usr/bin/env bash
# Build open-md-notes and stage a macOS .app bundle so it gets a real dock
# icon and LaunchServices identity (a bare `cargo run` binary shows the
# generic icon). Native architecture only — this is the local-dev packager;
# it also writes a drag-install DMG + checksum into target/dist/.
#
#   ./scripts/package-app.sh           # stage target/dist/open-md Notes (Rune).app
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd "$APP_DIR/../../../.." && pwd)"
DIST="$APP_DIR/target/dist"
APP="$DIST/open-md Notes (Rune).app"
ICON_SRC="$REPO_ROOT/packages/apps/desktop/tauri/src-tauri/icons/icon.icns"

cd "$APP_DIR"
cargo build --release

rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$APP_DIR/target/release/open-md-notes" "$APP/Contents/MacOS/open-md-notes"
cp "$ICON_SRC" "$APP/Contents/Resources/open-md-notes.icns"
chmod +x "$APP/Contents/MacOS/open-md-notes"

cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key><string>en</string>
  <key>CFBundleDisplayName</key><string>open-md Notes (Rune)</string>
  <key>CFBundleExecutable</key><string>open-md-notes</string>
  <key>CFBundleIdentifier</key><string>io.github.hieudoanm.open-md.notes</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundleIconFile</key><string>open-md-notes</string>
  <key>CFBundleName</key><string>open-md Notes (Rune)</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>0.0.1</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
</dict>
</plist>
PLIST
printf 'APPL????' > "$APP/Contents/PkgInfo"

codesign --force --sign - "$APP"

# DMG: the app plus an /Applications symlink for drag-install, compressed UDZO.
case "$(uname -m)" in
  arm64)  ARCH="arm64" ;;
  x86_64) ARCH="x86_64" ;;
  *)      ARCH="$(uname -m)" ;;
esac
DMG="$DIST/open-md-notes-rune-macos-$ARCH.dmg"
STAGING="$DIST/dmg-staging-$ARCH"
rm -rf "$DMG" "$DMG.sha256" "$STAGING"
mkdir -p "$STAGING"
cp -R "$APP" "$STAGING/open-md Notes (Rune).app"
ln -sf /Applications "$STAGING/Applications"
hdiutil create \
  -volname "open-md Notes (Rune)" \
  -srcfolder "$STAGING" \
  -ov -format UDZO \
  "$DMG"
rm -rf "$STAGING"
shasum -a 256 "$DMG" | sed "s|$DIST/||" > "$DMG.sha256"

echo "Wrote $APP"
echo "Wrote $DMG"
