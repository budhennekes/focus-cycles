#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
RELEASE_DIR="$ROOT_DIR/release"
APP_NAME="Focus Cycles"
APP_PATH="$RELEASE_DIR/$APP_NAME.app"
ZIP_PATH="$RELEASE_DIR/FocusCycles-mac-arm64.zip"
ELECTRON_APP="$ROOT_DIR/node_modules/electron/dist/Electron.app"

if [ ! -d "$ELECTRON_APP" ]; then
  echo "Electron.app not found at $ELECTRON_APP" >&2
  exit 1
fi

rm -rf "$RELEASE_DIR"
mkdir -p "$RELEASE_DIR"

echo "Copying Electron runtime..."
cp -R "$ELECTRON_APP" "$APP_PATH"

echo "Renaming executable and cleaning default app..."
mv "$APP_PATH/Contents/MacOS/Electron" "$APP_PATH/Contents/MacOS/$APP_NAME"
rm -rf "$APP_PATH/Contents/Resources/default_app.asar"
rm -f "$APP_PATH/Contents/Resources/electron.icns"

echo "Bundling Focus Cycles app payload..."
PAYLOAD_DIR="$APP_PATH/Contents/Resources/app"
mkdir -p "$PAYLOAD_DIR/electron"
cp -R "$ROOT_DIR/dist" "$PAYLOAD_DIR/dist"
cp "$ROOT_DIR/electron/main.cjs" "$PAYLOAD_DIR/electron/"
cp "$ROOT_DIR/electron/preload.cjs" "$PAYLOAD_DIR/electron/"
cp "$ROOT_DIR/electron/MenuTemplate.png" "$PAYLOAD_DIR/electron/"
cp "$ROOT_DIR/electron/MenuTemplate@2x.png" "$PAYLOAD_DIR/electron/"
cp "$ROOT_DIR/electron/icon.png" "$PAYLOAD_DIR/electron/"
cp "$ROOT_DIR/package.json" "$PAYLOAD_DIR/package.json"

if [ -f "$ROOT_DIR/electron/icon.icns" ]; then
  cp "$ROOT_DIR/electron/icon.icns" "$APP_PATH/Contents/Resources/icon.icns"
fi

echo "Updating Info.plist..."
APP_VERSION="$(node -p "require('$ROOT_DIR/package.json').version")"
PLIST="$APP_PATH/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName $APP_NAME" "$PLIST" || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string $APP_NAME" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleName $APP_NAME" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleExecutable $APP_NAME" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier com.bud.focuscycles" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $APP_VERSION" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $APP_VERSION" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleIconFile icon.icns" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :LSMinimumSystemVersion 12.0" "$PLIST" || true

echo "Ad-hoc signing app bundle..."
xattr -cr "$APP_PATH" || true
codesign --force --deep --sign - "$APP_PATH"
codesign --verify --deep --strict "$APP_PATH"

echo "Creating macOS ZIP archive..."
ditto -c -k --sequesterRsrc --keepParent "$APP_PATH" "$ZIP_PATH"

echo "SHA-256:"
shasum -a 256 "$ZIP_PATH"
ls -lh "$ZIP_PATH"
