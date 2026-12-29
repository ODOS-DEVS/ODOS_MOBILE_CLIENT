#!/usr/bin/env bash
# Draws the app icon, Android layers, notification icon, splash marks and
# favicon from the vector files in assets/images/source.
# Run after changing one of them: npm run generate-icons
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
python3 "$ROOT/scripts/render-app-icons.py"
bash "$ROOT/scripts/validate-android-assets.sh"
