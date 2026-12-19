#!/bin/sh
# Regenerates docs/screenshot.jpg: a made-up rower ("Alex") on the Athlete threshold plan with the simulated HR monitor,
# fast-forwarded to about 37 minutes in (pass another second count as the first argument). Needs python3 and Google Chrome.
# The simulated athlete is random, so each run looks a little different. Run from the repository root.
set -e
T=${1:-2230}
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
TMP=$(mktemp -d)
python3 - "$TMP" <<'PY'
import sys
html = open('index.html').read(); js = open('docs/screenshot-harness.js').read()
i = html.rindex('</body>')
open(sys.argv[1] + '/index.html', 'w').write(html[:i] + '<script>\n' + js + '</script>\n' + html[i:])
PY
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$TMP/profile" --window-size=1440,900 \
  --force-device-scale-factor=2 --virtual-time-budget=6000 --screenshot="$TMP/shot.png" "file://$TMP/index.html?t=$T" >/dev/null 2>&1
if command -v sips >/dev/null; then                      # macOS: resize to 1600 px wide and save as JPEG
  sips -Z 1600 "$TMP/shot.png" --out "$TMP/small.png" >/dev/null
  sips -s format jpeg -s formatOptions 85 "$TMP/small.png" --out docs/screenshot.jpg >/dev/null
else
  cp "$TMP/shot.png" docs/screenshot.png; echo "Saved docs/screenshot.png (resize it and save as docs/screenshot.jpg)"
fi
rm -rf "$TMP"
echo "docs/screenshot.jpg updated"
