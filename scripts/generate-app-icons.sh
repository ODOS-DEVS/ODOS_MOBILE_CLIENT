#!/usr/bin/env bash
# Draws the app icon, Android layers, notification icon and favicon from the
# app's own font. Run after changing the wordmark: npm run generate-icons
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
python3 "$ROOT/scripts/render-app-icons.py"
bash "$ROOT/scripts/validate-android-assets.sh"
