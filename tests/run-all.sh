#!/usr/bin/env bash
# Full local check: rebuild, then every suite. Exits non-zero on the first failure.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/build.py
node tests/unit.js
node tests/contrast.js
node tests/e2e.js
node tests/fixes.js
node tests/round2.js
node tests/round3.js
node tests/playtester4.js
FULL=1 node tests/a11y.js
node tests/overflow.js
node tests/overlay.js
echo "build $(cat dist/build.txt): all suites green"
