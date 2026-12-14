#!/usr/bin/env bash
set -euo pipefail

RELEASE_DIR="${1:?Bitte einen Release-Pfad angeben.}"
[[ -d "$RELEASE_DIR" ]] || { echo 'Release-Pfad ist kein Verzeichnis.' >&2; exit 1; }
cd "$RELEASE_DIR"

# The manifest is deterministic and excludes mutable runtime data and the venv.
find . -type f ! -path './data/*' ! -path './.venv/*' ! -name 'SHA256SUMS' \
  -printf '%P\n' | sort | xargs sha256sum > SHA256SUMS
chmod 0640 SHA256SUMS
echo "Prüfsummenmanifest erstellt: $RELEASE_DIR/SHA256SUMS"
